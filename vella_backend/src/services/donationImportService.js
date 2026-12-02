// Bulk import of past donation history (spreadsheet "Donations" sheet). Each row
// becomes one donationRecords entry of type "imported": a verified, completed
// donation with no drive or request behind it. It counts for the donor's
// history, eligibility dates, rewards (silently) and the monthly reports, and
// a whole import can be undone.

const { db, FieldValue } = require("../config/firebase");
const { calculateNextEligibleDate } = require("../helpers/donorHelpers");
const { refreshDonorRewards } = require("./rewardsService");
const { normalizeMobileNumber, normalizeDateOfBirth } = require("./accountLinkService");
const { buildFullName } = require("../helpers/nameHelpers");

const BATCH_ID = /^[A-Za-z0-9_-]{8,64}$/;
const DONOR_ID = /^VL-\d{4}-\d+$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ROWS = 100;

const httpError = (status, message) => Object.assign(new Error(message), { status });

const text = (value, max) => String(value ?? "").trim().slice(0, max);

// A real calendar date that is not in the future, as "YYYY-MM-DD" (or null).
const isoDate = (raw, today = new Date()) => {
    const value = normalizeDateOfBirth(raw);
    if (!ISO_DATE.test(value)) return null;
    const date = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
    return date > today ? null : value;
};

const nameOf = (profile = {}) => buildFullName(profile).toLowerCase();

// Finds the donor a row is about: by donor ID, or by mobile number + birthdate.
// A donor whose birthdate is unverified (imported from age only) is found by
// mobile number + name instead, since the stored birthdate is a placeholder.
const findDonorUid = async ({ donorId, mobileNumber, dateOfBirth, firstName, lastName, middleName, nameSuffix }) => {
    if (donorId) {
        const found = await db.collection("donors").where("donorId", "==", String(donorId).toUpperCase()).limit(2).get();
        if (found.empty) return { error: "No donor has that Donor ID." };
        return { uid: found.docs[0].id };
    }

    const mobile = normalizeMobileNumber(mobileNumber);
    const birthdate = isoDate(dateOfBirth, new Date("9999-12-31"));
    const name = nameOf({ firstName, lastName, middleName, nameSuffix });
    if (!mobile || (!birthdate && !name)) {
        return { error: "Give a Donor ID, or a mobile number and a birthdate." };
    }

    let donors = [];
    if (birthdate) {
        const found = await db
            .collection("users")
            .where("profile.mobileNumber", "==", mobile)
            .where("profile.dateOfBirth", "==", birthdate)
            .get();
        // A placeholder birthdate is not a match for a typed one.
        donors = found.docs.filter(
            (doc) => doc.data().role === "mobile_user" && doc.data().profile?.dateOfBirthVerified !== false
        );
    }
    if (!donors.length && name) {
        const found = await db.collection("users").where("profile.mobileNumber", "==", mobile).get();
        donors = found.docs.filter((doc) => {
            const user = doc.data();
            return user.role === "mobile_user" && user.profile?.dateOfBirthVerified === false && nameOf(user.profile) === name;
        });
    }
    if (!donors.length) return { error: "No donor matches that mobile number and birthdate." };
    if (donors.length > 1) return { error: "More than one donor matches. Use the Donor ID." };
    return { uid: donors[0].id };
};

const sameDay = (value) => String(value ?? "").slice(0, 10);

const importDonations = async (adminUid, { batchId, rows, fileName, groupId } = {}) => {
    if (!BATCH_ID.test(String(batchId ?? ""))) throw httpError(400, "Invalid import id.");
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > MAX_ROWS) {
        throw httpError(400, `Send between 1 and ${MAX_ROWS} rows at a time.`);
    }

    const skipped = [];
    const accepted = [];
    const seen = new Set();

    // Many rows are about the same donor: look each donor up once, in parallel.
    const lookups = new Map();
    const keyOf = (row) =>
        DONOR_ID.test(text(row?.donorId, 40))
            ? text(row.donorId, 40).toUpperCase()
            : `${normalizeMobileNumber(row?.mobileNumber)}|${row?.dateOfBirth}|${nameOf(row)}`;
    for (const row of rows) {
        const key = keyOf(row);
        if (!lookups.has(key)) {
            const donorId = text(row?.donorId, 40);
            lookups.set(
                key,
                findDonorUid({
                    donorId: DONOR_ID.test(donorId) ? donorId : "",
                    mobileNumber: row?.mobileNumber,
                    dateOfBirth: row?.dateOfBirth,
                    firstName: row?.firstName,
                    lastName: row?.lastName,
                    middleName: row?.middleName,
                    nameSuffix: row?.nameSuffix,
                })
            );
        }
    }
    await Promise.all(lookups.values());

    for (const [index, row] of rows.entries()) {
        const rowNumber = Number.isInteger(row?.rowNumber) ? row.rowNumber : index + 1;
        const donationDate = isoDate(row?.donationDate);
        if (!donationDate) {
            skipped.push({ rowNumber, reason: "Donation date is not a valid date." });
            continue;
        }
        const donorId = text(row.donorId, 40);
        if (donorId && !DONOR_ID.test(donorId)) {
            skipped.push({ rowNumber, reason: "Donor ID looks wrong (like VL-2026-0011)." });
            continue;
        }

        const found = await lookups.get(keyOf(row));
        if (found.error) {
            skipped.push({ rowNumber, reason: found.error });
            continue;
        }

        const key = `${found.uid}|${donationDate}`;
        if (seen.has(key)) {
            skipped.push({ rowNumber, reason: "Same donation as another row in this file." });
            continue;
        }
        seen.add(key);
        accepted.push({
            rowNumber,
            uid: found.uid,
            donationDate,
            place: text(row.place, 150),
            note: text(row.note, 300),
        });
    }

    // A donor can only have one donation on a day: skip what already exists.
    const donorUids = [...new Set(accepted.map((item) => item.uid))];
    const recordSets = await Promise.all(
        donorUids.map((uid) => db.collection("donationRecords").where("donorUid", "==", uid).get())
    );
    const existing = new Map(donorUids.map((uid, i) => [uid, recordSets[i]]));
    const fresh = [];
    accepted.forEach((item) => {
        const already = existing.get(item.uid).docs.some((doc) => sameDay(doc.data().donationDate) === item.donationDate);
        if (already) skipped.push({ rowNumber: item.rowNumber, reason: "This donor already has a donation on that date." });
        else fresh.push(item);
    });

    const imported = [];
    if (fresh.length) {
        const donorDocs = await Promise.all(fresh.map((item) => db.collection("donors").doc(item.uid).get()));
        const donorOf = new Map(fresh.map((item, i) => [item.uid, donorDocs[i]]));

        const batch = db.batch();
        for (const item of fresh) {
            const donor = donorOf.get(item.uid);
            batch.set(db.collection("donationRecords").doc(`imp_${batchId}_${item.rowNumber}`), {
                donorUid: item.uid,
                donorId: donor.exists ? donor.data().donorId : null,
                donationType: "imported",
                referenceId: null,
                donationDate: item.donationDate,
                bloodStatus: "verified",
                place: item.place,
                note: item.note,
                // What the donor's last donation date was before this import, for undo.
                donorLastDonationBefore: donor.exists ? donor.data().lastDonationDate ?? null : null,
                importBatchId: batchId,
                verifiedBy: adminUid,
                createdAt: FieldValue.serverTimestamp(),
            });
            imported.push({ rowNumber: item.rowNumber, donorUid: item.uid });
        }

        const batchRef = db.collection("donorImports").doc(batchId);
        const batchSnap = await batchRef.get();
        batch.set(
            batchRef,
            {
                kind: "donations",
                createdBy: adminUid,
                updatedAt: FieldValue.serverTimestamp(),
                importedCount: FieldValue.increment(fresh.length),
                ...(batchSnap.exists
                    ? {}
                    : {
                          ...(BATCH_ID.test(String(groupId ?? "")) ? { groupId } : {}),
                          createdAt: FieldValue.serverTimestamp(),
                          fileName: text(fileName, 200),
                      }),
            },
            { merge: true }
        );
        await batch.commit();

        // Each affected donor: newest donation date (never older than what they
        // already had), eligibility, and rewards, silently.
        for (const uid of new Set(fresh.map((item) => item.uid))) {
            const donor = donorOf.get(uid);
            if (donor.exists) {
                const dates = fresh.filter((item) => item.uid === uid).map((item) => item.donationDate);
                const latest = [donor.data().lastDonationDate, ...dates].filter(Boolean).map(sameDay).sort().pop();
                await db.collection("donors").doc(uid).update({
                    lastDonationDate: latest,
                    nextEligibleDonationDate: calculateNextEligibleDate(latest),
                });
            }
            await refreshDonorRewards(uid, { notify: false, includeReferrer: false }).catch(() => {});
        }
    }

    return { batchId, imported, skipped };
};

// Removes the donations of one import and puts the affected donors' last
// donation date, eligibility and rewards back in line with what remains.
const undoDonationImport = async (adminUid, batchId) => {
    if (!BATCH_ID.test(String(batchId ?? ""))) throw httpError(400, "Invalid import id.");

    const snapshot = await db.collection("donationRecords").where("importBatchId", "==", batchId).get();
    const records = snapshot.docs.map((doc) => ({ ref: doc.ref, ...doc.data() }));

    for (let i = 0; i < records.length; i += 400) {
        const batch = db.batch();
        records.slice(i, i + 400).forEach((record) => batch.delete(record.ref));
        await batch.commit();
    }

    const uids = [...new Set(records.map((record) => record.donorUid))];
    for (const uid of uids) {
        const donorRef = db.collection("donors").doc(uid);
        const donor = await donorRef.get();
        if (donor.exists) {
            const mine = records.filter((record) => record.donorUid === uid);
            // The earliest "before" value is the donor's date before the first chunk.
            const before = mine.some((record) => !record.donorLastDonationBefore)
                ? null
                : mine.map((record) => sameDay(record.donorLastDonationBefore)).sort()[0];
            const remaining = (await db.collection("donationRecords").where("donorUid", "==", uid).get()).docs.map((doc) =>
                sameDay(doc.data().donationDate)
            );
            const latest = [before, ...remaining].filter(Boolean).sort().pop() || null;
            await donorRef.update({
                lastDonationDate: latest,
                nextEligibleDonationDate: calculateNextEligibleDate(latest),
            });
        }
        await refreshDonorRewards(uid, { notify: false, includeReferrer: false }).catch(() => {});
    }

    await db.collection("donorImports").doc(batchId).set(
        {
            undoneBy: adminUid,
            undoneAt: FieldValue.serverTimestamp(),
            undoneCount: FieldValue.increment(records.length),
        },
        { merge: true }
    );

    return { batchId, deleted: records.length, kept: [] };
};

module.exports = { importDonations, undoDonationImport, MAX_ROWS };
