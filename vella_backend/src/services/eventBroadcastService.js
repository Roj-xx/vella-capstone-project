const { db } = require("../config/firebase");
const { batchFetchDocs } = require("../helpers/firestoreBatch");
const { USER_ROLE, DONOR_STATUS } = require("../constants/enums");
const { isWithinDonationInterval, bloodTypeMatches } = require("../helpers/eligibility");
const { sendSms, normalizePhNumber } = require("./smsService");
const { getSystemSettings } = require("./systemSettingsService");
const { notifyUser } = require("./notificationService");

// Pure. candidates: [{ uid, donorStatus, mobileNumber, bloodType, lastDonationDate }].
// Eligibility first, then the demo-mode recipient filter. Returns the normalized number.
const selectAudience = ({ kind, neededBloodType, candidates, settings, now = new Date() }) => {
    const eligible = candidates
        .filter(
            (c) =>
                c.donorStatus === DONOR_STATUS.VERIFIED &&
                !isWithinDonationInterval(c.lastDonationDate, now) &&
                (kind !== "request" || bloodTypeMatches(c.bloodType, neededBloodType))
        )
        .map((c) => ({ uid: c.uid, mobileNumber: normalizePhNumber(c.mobileNumber) }))
        .filter((c) => c.mobileNumber);

    if (!settings?.demoMode) return eligible;
    return eligible.filter((c) => settings.demoRecipientUid && c.uid === settings.demoRecipientUid);
};

const loadCandidates = async () => {
    const snapshot = await db
        .collection("users")
        .where("role", "==", USER_ROLE.USER)
        .where("donorStatus", "==", DONOR_STATUS.VERIFIED)
        .get();
    const donors = await batchFetchDocs("donors", snapshot.docs.map((d) => d.id));
    return snapshot.docs.map((doc) => ({
        uid: doc.id,
        donorStatus: doc.data().donorStatus,
        mobileNumber: doc.data().profile?.mobileNumber,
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
        const text = `Vella: New blood ${kind} on ${date}, ${event.startTime}-${event.endTime} at ${place}. Open the app to join.`;
        const urgent = event.urgencyLevel === "high";

        const audience = selectAudience({
            kind,
            neededBloodType: event.bloodTypeNeeded,
            candidates: await loadCandidates(),
            settings: await getSystemSettings(),
            now: new Date(),
        });

        for (const { uid, mobileNumber } of audience) {
            const note = {
                type: isDrive ? "drive_created" : "request_created",
                title: isDrive ? "New donation drive" : `${urgent ? "Urgent: " : ""}${event.bloodTypeNeeded} blood needed`,
                message: `${event.title} · ${date} ${event.startTime} at ${place}.`,
                refs: isDrive ? { driveId: eventId } : { requestId: eventId, urgent },
            };
            await Promise.allSettled([
                sendSms(mobileNumber, text),
                // notifyUser already pushes; the explicit push is skipped to avoid a duplicate alert
                notifyUser(uid, note),
            ]);
        }
    } catch (error) {
        console.error("announceNewEvent failed", error);
    }
};

module.exports = { selectAudience, announceNewEvent };
