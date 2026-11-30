const { db } = require("../config/firebase");
const { batchFetchDocs } = require("../helpers/firestoreBatch");
const { isUnlinkedImport } = require("../helpers/donorHelpers");
const { USER_ROLE, DONOR_STATUS } = require("../constants/enums");
const { isWithinDonationInterval, bloodTypeMatches } = require("../helpers/eligibility");
const { sendSms, normalizePhNumber } = require("./smsService");
const { getSystemSettings } = require("./systemSettingsService");
const { notifyUser } = require("./notificationService");

// Demo mode limits event notifications to the single demo recipient (none if unset).
const applyDemoFilter = (uids, settings) =>
    settings?.demoMode
        ? uids.filter((uid) => settings.demoRecipientUid && uid === settings.demoRecipientUid)
        : uids;

// Pure. candidates: [{ uid, donorStatus, mobileNumber, bloodType, lastDonationDate }].
// Eligibility first, then the demo-mode recipient filter. mobileNumber is the
// normalized 639xxxxxxxxx or null (no usable phone: still gets in-app/push, no SMS).
const selectAudience = ({ kind, neededBloodType, candidates, settings, now = new Date() }) => {
    const eligible = candidates
        .filter(
            (c) =>
                c.donorStatus === DONOR_STATUS.VERIFIED &&
                !isWithinDonationInterval(c.lastDonationDate, now) &&
                (kind !== "request" || bloodTypeMatches(c.bloodType, neededBloodType))
        )
        .map((c) => ({ uid: c.uid, mobileNumber: normalizePhNumber(c.mobileNumber) }));

    const allowed = new Set(applyDemoFilter(eligible.map((c) => c.uid), settings));
    return eligible.filter((c) => allowed.has(c.uid));
};

// All mobile users (any donor status); donor docs are only fetched for verified ones.
const loadUsers = async () => {
    const snapshot = await db.collection("users").where("role", "==", USER_ROLE.USER).get();
    const verified = snapshot.docs.filter((d) => d.data().donorStatus === DONOR_STATUS.VERIFIED);
    const donors = await batchFetchDocs("donors", verified.map((d) => d.id));
    return snapshot.docs.map((doc) => ({
        uid: doc.id,
        donorStatus: doc.data().donorStatus,
        // Imported donors who haven't linked an app account get no SMS.
        mobileNumber: isUnlinkedImport(doc.data()) ? undefined : doc.data().profile?.mobileNumber,
        bloodType: donors[doc.id]?.bloodType,
        lastDonationDate: donors[doc.id]?.lastDonationDate,
    }));
};

// Never throws: event creation must not depend on SMS/push health.
const announceNewEvent = async (kind, eventId, event) => {
    try {
        const isDrive = kind === "drive";
        const date = isDrive ? event.driveDate : event.requestDate;
        const place = [event.venue, event.municipality].filter(Boolean).join(", ");
        const range = [event.startTime, event.endTime].map((t) => String(t ?? "").trim()).filter(Boolean).join("-");
        const text = `VELLA: New blood ${kind} on ${date}${range ? `, ${range}` : ""} at ${place}. Open the app to join.`;
        const urgent = event.urgencyLevel === "high";

        const users = await loadUsers();
        const settings = await getSystemSettings();
        const audience = selectAudience({
            kind,
            neededBloodType: event.bloodTypeNeeded,
            candidates: users,
            settings,
            now: new Date(),
        });
        const phones = new Map(audience.map((a) => [a.uid, a.mobileNumber]));
        // Anyone can join a drive, so every mobile user gets the in-app alert; SMS stays eligible-only.
        const inAppUids = isDrive
            ? applyDemoFilter(users.map((u) => u.uid), settings)
            : audience.map((a) => a.uid);

        for (const uid of inAppUids) {
            const mobileNumber = phones.get(uid);
            const note = {
                type: isDrive ? "drive_created" : "request_created",
                title: isDrive ? "New donation drive" : `${urgent ? "Urgent: " : ""}${event.bloodTypeNeeded} blood needed`,
                message: `${event.title} is on ${date}${event.startTime ? ` at ${event.startTime}` : ""}, ${place}. Tap to join.`,
                refs: isDrive ? { driveId: eventId } : { requestId: eventId, urgent },
            };
            await Promise.allSettled([
                mobileNumber ? sendSms(mobileNumber, text) : null,
                // notifyUser already pushes; the explicit push is skipped to avoid a duplicate alert
                notifyUser(uid, note),
            ]);
        }
    } catch (error) {
        console.error("announceNewEvent failed", error);
    }
};

module.exports = { selectAudience, announceNewEvent, applyDemoFilter };
