// Bulk import of staff-added donors (spreadsheet rows). Each donor is created
// exactly like createManualDonor does (same ML-/VL- counters, same documents),
// plus an importBatchId so a whole import can be traced and undone. Existing
// donors are never changed: duplicates are skipped and reported.

const { db, FieldValue } = require("../config/firebase");
const {
    USER_ROLE,
    ACCOUNT_STATUS,
    DONOR_STATUS,
    REGISTRATION_TYPES,
} = require("../constants/enums");
const {
    generateDonorId,
    generateManualUserId,
    calculateNextEligibleDate,
} = require("../helpers/donorHelpers");
const { buildFullName } = require("../helpers/nameHelpers");
const { standardizeDonorRow } = require("../helpers/donorImportRules");
const { undoDonationImport } = require("./donationImportService");

const BATCH_ID = /^[A-Za-z0-9_-]{8,64}$/;
// 100 donors = 200 documents + counters + batch record, well under Firestore's
// 500 writes per transaction.
const MAX_ROWS = 100;

const httpError = (status, message) => Object.assign(new Error(message), { status });

const fullNameOf = (profile = {}) =>
    buildFullName({
        firstName: profile.firstName,
        lastName: profile.lastName,
        middleName: profile.middleName,
        nameSuffix: profile.nameSuffix,
    });

// Same rule as the Add Donor form: mobile + birthdate + name all match.
const existsAlready = async (data) => {
    const snapshot = await db
        .collection("users")
        .where("profile.mobileNumber", "==", data.mobileNumber)
        .where("profile.dateOfBirth", "==", data.dateOfBirth)
        .get();
    const name = fullNameOf(data);
    return snapshot.docs.some((doc) => fullNameOf(doc.data().profile) === name);
};

// Numbers freed by an undone import (counterData.releasedNumbers) are handed out
// first, lowest first, then the counter continues. Only the undo adds to that
// list, and only for donors that had no activity, so no reused number can
// belong to a donor with history.
const takeNumbers = (counterData, field, count) => {
  const released = [...(counterData.releasedNumbers || [])].sort((a, b) => a - b);
  const reused = released.splice(0, count);
  const fresh = count - reused.length;
  const start = counterData[field];
  return {
    numbers: [...reused, ...Array.from({ length: fresh }, (_, i) => start + 1 + i)],
    counter: start + fresh,
    released,
  };
};

const trailingNumber = (id) => {
  const match = /(\d+)$/.exec(String(id ?? ""));
  return match ? Number(match[1]) : null;
};

const importDonors = async (adminUid, { batchId, rows, fileName, groupId } = {}) => {
    if (!BATCH_ID.test(String(batchId ?? ""))) throw httpError(400, "Invalid import id.");
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > MAX_ROWS) {
        throw httpError(400, `Send between 1 and ${MAX_ROWS} rows at a time.`);
    }

    const skipped = [];
    const accepted = [];
    const seen = new Set();

    rows.forEach((row, index) => {
        const rowNumber = Number.isInteger(row?.rowNumber) ? row.rowNumber : index + 1;
        const result = standardizeDonorRow(row);
        if (!result.ok) return skipped.push({ rowNumber, reason: result.reason });

        const key = `${result.data.mobileNumber}|${result.data.dateOfBirth}|${fullNameOf(result.data)}`;
        if (seen.has(key)) return skipped.push({
                rowNumber,
                reason: result.data.dateOfBirthVerified === false
                    ? "Duplicate of another row in this file (same name, mobile number and age). If they are different people, give their birthdates."
                    : "Duplicate of another row in this file.",
            });
        seen.add(key);
        accepted.push({ rowNumber, data: result.data });
    });

    const fresh = [];
    const duplicate = await Promise.all(accepted.map((item) => existsAlready(item.data)));
    accepted.forEach((item, i) => {
        if (duplicate[i]) skipped.push({ rowNumber: item.rowNumber, reason: "Donor already exists." });
        else fresh.push(item);
    });

    const imported = [];
    if (fresh.length) {
        await db.runTransaction(async (transaction) => {
            imported.length = 0; // a retried transaction starts over
            const donorCounterRef = db.collection("system").doc("donorCounter");
            const manualCounterRef = db.collection("system").doc("manualUserCounter");
            const batchRef = db.collection("donorImports").doc(batchId);
            const donorCounter = await transaction.get(donorCounterRef);
            const manualCounter = await transaction.get(manualCounterRef);
            const batchSnap = await transaction.get(batchRef);

            if (!donorCounter.exists) throw httpError(500, "Donor counter not initialized.");
            if (!manualCounter.exists) throw httpError(500, "Manual user counter not initialized.");

            const year = new Date().getFullYear();
            const donorNumbers = takeNumbers(donorCounter.data(), "donorCounter", fresh.length);
            const manualNumbers = takeNumbers(manualCounter.data(), "manualUserCounter", fresh.length);

            // Never overwrite an existing account, whatever the counters say.
            const uids = manualNumbers.numbers.map((number) => generateManualUserId(year, number));
            for (const uid of uids) {
                if ((await transaction.get(db.collection("users").doc(uid))).exists) {
                    throw httpError(500, "An ID conflict was found. Nothing was imported; please try again.");
                }
            }

            for (const [index, { rowNumber, data }] of fresh.entries()) {
                const uid = uids[index];
                const donorId = generateDonorId(year, donorNumbers.numbers[index]);

                transaction.set(db.collection("users").doc(uid), {
                    email: null,
                    role: USER_ROLE.USER,
                    registrationType: REGISTRATION_TYPES.IMPORTED,
                    accountStatus: ACCOUNT_STATUS.ACTIVE,
                    donorStatus: DONOR_STATUS.VERIFIED,
                    createdAt: FieldValue.serverTimestamp(),
                    lastLogin: null,
                    importBatchId: batchId,
                    profile: {
                        firstName: data.firstName,
                        lastName: data.lastName,
                        middleName: data.middleName || "",
                        nameSuffix: data.nameSuffix || "",
                        dateOfBirth: data.dateOfBirth,
                        ...(data.dateOfBirthVerified === false ? { dateOfBirthVerified: false } : {}),
                        gender: data.gender,
                        mobileNumber: data.mobileNumber,
                        region: data.region,
                        province: data.province,
                        municipality: data.municipality,
                        barangay: data.barangay,
                        profileImage: "",
                        points: 0,
                    },
                });

                transaction.set(db.collection("donors").doc(uid), {
                    donorId,
                    bloodType: data.bloodType,
                    donorType: data.donorType,
                    lastDonationDate: data.lastDonationDate || null,
                    nextEligibleDonationDate: calculateNextEligibleDate(data.lastDonationDate),
                    adminRemarks: "",
                    verifiedBy: adminUid,
                    verifiedAt: FieldValue.serverTimestamp(),
                    submittedAt: null,
                    importBatchId: batchId,
                });

                imported.push({ rowNumber, uid, donorId });
            }

            transaction.update(donorCounterRef, {
                donorCounter: donorNumbers.counter,
                releasedNumbers: donorNumbers.released,
            });
            transaction.update(manualCounterRef, {
                manualUserCounter: manualNumbers.counter,
                releasedNumbers: manualNumbers.released,
            });
            transaction.set(
                batchRef,
                {
                    createdBy: adminUid,
                    updatedAt: FieldValue.serverTimestamp(),
                    importedCount: FieldValue.increment(fresh.length),
                    // The first chunk of an import stamps its start time and file name.
                    ...(batchSnap.exists
                        ? {}
                        : {
                              kind: "donors",
                              // Ties this batch to the past-donation batch of the same file.
                              ...(BATCH_ID.test(String(groupId ?? "")) ? { groupId } : {}),
                              createdAt: FieldValue.serverTimestamp(),
                              fileName: typeof fileName === "string" ? fileName.trim().slice(0, 200) : "",
                          }),
                },
                { merge: true }
            );
        });
    }

    return { batchId, imported, skipped };
};

// Has this donor done anything since being imported? Such donors are kept.
const hasActivity = async (uid) => {
    const checks = ["driveParticipants", "requestParticipants", "donationRecords"].map((name) =>
        db.collection(name).where("donorUid", "==", uid).limit(1).get()
    );
    return (await Promise.all(checks)).some((snapshot) => !snapshot.empty);
};

// Removes the donors created by one import. Donors who linked an app account
// or have any activity are skipped and reported, never deleted.
const undoDonorImport = async (adminUid, batchId) => {
    if (!BATCH_ID.test(String(batchId ?? ""))) throw httpError(400, "Invalid import id.");

    // A batch of past donations is undone by its own routine.
    const batchDoc = await db.collection("donorImports").doc(batchId).get();
    if (batchDoc.exists && batchDoc.data().kind === "donations") {
        return undoDonationImport(adminUid, batchId);
    }

    const snapshot = await db.collection("users").where("importBatchId", "==", batchId).get();
    const kept = [];
    let deleted = 0;
    const freed = { donor: [], manual: [] };

    for (const doc of snapshot.docs) {
        const user = doc.data();
        let reason = null;
        if (user.registrationType !== REGISTRATION_TYPES.IMPORTED) {
            reason = "Already linked to an app account.";
        } else if (await hasActivity(doc.id)) {
            reason = "Has joined a drive or request, or has donation records.";
        }

        if (reason) {
            kept.push({ uid: doc.id, reason });
            continue;
        }

        const donorSnap = await db.collection("donors").doc(doc.id).get();
        const donorNumber = trailingNumber(donorSnap.exists ? donorSnap.data().donorId : null);
        const manualNumber = trailingNumber(doc.id);

        // Both documents go together; then any subcollections (notifications).
        const batch = db.batch();
        batch.delete(db.collection("donors").doc(doc.id));
        batch.delete(doc.ref);
        await batch.commit();
        await db.recursiveDelete(doc.ref);
        deleted += 1;
        if (donorNumber !== null) freed.donor.push(donorNumber);
        if (manualNumber !== null) freed.manual.push(manualNumber);
    }

    // Free the removed donors' numbers for the next import. If this fails the
    // donors are already gone, so the numbers are only skipped, never reused wrongly.
    try {
        if (freed.donor.length) {
            await db.collection("system").doc("donorCounter").update({
                releasedNumbers: FieldValue.arrayUnion(...freed.donor),
            });
        }
        if (freed.manual.length) {
            await db.collection("system").doc("manualUserCounter").update({
                releasedNumbers: FieldValue.arrayUnion(...freed.manual),
            });
        }
    } catch (error) {
        console.error("could not free ID numbers after undo", error);
    }

    await db.collection("donorImports").doc(batchId).set(
        {
            undoneBy: adminUid,
            undoneAt: FieldValue.serverTimestamp(),
            undoneCount: FieldValue.increment(deleted),
        },
        { merge: true }
    );

    return { batchId, deleted, kept };
};

const iso = (stamp) => stamp?.toDate?.().toISOString() ?? null;

// The latest imports (newest first) with how many of their donors are still in
// the system, so staff can undo an earlier import.
const listDonorImports = async () => {
    const snapshot = await db.collection("donorImports").orderBy("createdAt", "desc").limit(50).get();

    return Promise.all(
        snapshot.docs.map(async (doc) => {
            const data = doc.data();
            const kind = data.kind || "donors";
            const [remaining, creator] = await Promise.all([
                db
                    .collection(kind === "donations" ? "donationRecords" : "users")
                    .where("importBatchId", "==", doc.id)
                    .count()
                    .get(),
                data.createdBy ? db.collection("users").doc(data.createdBy).get() : null,
            ]);
            const profile = creator?.exists ? creator.data().profile : null;
            return {
                batchId: doc.id,
                kind,
                groupId: data.groupId || null,
                fileName: data.fileName || "",
                createdAt: iso(data.createdAt),
                createdByName: (profile && buildFullName(profile)) || creator?.data?.().email || "Staff",
                importedCount: data.importedCount || 0,
                undoneCount: data.undoneCount || 0,
                undoneAt: iso(data.undoneAt),
                remaining: remaining.data().count,
            };
        })
    );
};

module.exports = { importDonors, undoDonorImport, listDonorImports, MAX_ROWS };
