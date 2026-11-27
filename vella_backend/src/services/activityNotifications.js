// Donor notifications for donation drives and blood requests (SRS Module 12).
// Always fire-and-forget: a notification failure never fails the staff action.

const { db } = require("../config/firebase");
const { batchFetchDocs } = require("../helpers/firestoreBatch");
const { USER_ROLE, DONOR_STATUS } = require("../constants/enums");
const { isWithinDonationInterval, bloodTypeMatches } = require("../helpers/eligibility");
const { notifyUser, notifyAllMobileUsers } = require("./notificationService");

const ACTIVE_ATTENDANCE = ["joined", "present"];

const when = (item, dateField) =>
    [item[dateField], item.startTime].filter(Boolean).join(" ");

const place = (item) => [item.venue, item.municipality].filter(Boolean).join(", ");

const notifyEach = (uids, notification) =>
    Promise.all(uids.map((uid) => notifyUser(uid, notification).catch(() => {})));

const participantUids = async (collection, field, id) => {
    const snapshot = await db.collection(collection).where(field, "==", id).get();
    return snapshot.docs
        .map((doc) => doc.data())
        .filter((p) => ACTIVE_ATTENDANCE.includes(p.attendanceStatus))
        .map((p) => p.donorUid);
};

// Verified donors who match the blood type and are past the donation interval.
const matchingDonorUids = async (bloodTypeNeeded) => {
    const snapshot = await db
        .collection("users")
        .where("role", "==", USER_ROLE.USER)
        .where("donorStatus", "==", DONOR_STATUS.VERIFIED)
        .get();
    const uids = snapshot.docs.map((doc) => doc.id);
    const donors = await batchFetchDocs("donors", uids);
    return uids.filter((uid) => {
        const donor = donors[uid];
        return (
            donor &&
            bloodTypeMatches(donor.bloodType, bloodTypeNeeded) &&
            !isWithinDonationInterval(donor.lastDonationDate)
        );
    });
};

const run = (label, work) => {
    void work().catch((error) => console.error(`notification (${label}) failed`, error));
};

const driveRefs = (drive) => ({ driveId: drive.driveId });
const requestRefs = (request) => ({ requestId: request.requestId });

const notifyDrive = (kind, drive) =>
    run(`drive ${kind}`, async () => {
        if (!drive?.driveId) return;
        if (kind === "created") {
            await notifyAllMobileUsers({
                type: "drive_created",
                title: "New donation drive",
                message: `${drive.title} · ${when(drive, "driveDate")} at ${place(drive)}.`,
                refs: driveRefs(drive),
            });
            return;
        }
        const messages = {
            updated: ["drive_updated", "Donation drive updated", `${drive.title} has new details. Check the drive before you go.`],
            rescheduled: ["drive_rescheduled", "Donation drive rescheduled", `${drive.title} is now on ${when(drive, "driveDate")} at ${place(drive)}.`],
            cancelled: ["drive_cancelled", "Donation drive cancelled", `${drive.title} on ${drive.driveDate} has been cancelled.`],
        }[kind];
        if (!messages) return;
        const [type, title, message] = messages;
        const uids = await participantUids("driveParticipants", "driveId", drive.driveId);
        await notifyEach(uids, { type, title, message, refs: driveRefs(drive) });
    });

const notifyRequest = (kind, request) =>
    run(`request ${kind}`, async () => {
        if (!request?.requestId) return;
        const urgent = request.urgencyLevel === "high";
        if (kind === "created" || kind === "updated") {
            // Targeted: only donors who could respond (SRS 8.3, 12.2).
            const uids = await matchingDonorUids(request.bloodTypeNeeded);
            await notifyEach(uids, {
                type: kind === "created" ? "request_created" : "request_updated",
                title: `${urgent ? "Urgent: " : ""}${request.bloodTypeNeeded} blood needed`,
                message: `${request.title} · ${when(request, "requestDate")} at ${place(request)}. You match this request.`,
                refs: { ...requestRefs(request), urgent },
            });
            return;
        }
        const messages = {
            rescheduled: ["request_rescheduled", "Blood request rescheduled", `${request.title} is now on ${when(request, "requestDate")} at ${place(request)}.`],
            cancelled: ["request_cancelled", "Blood request cancelled", `${request.title} on ${request.requestDate} has been cancelled.`],
        }[kind];
        if (!messages) return;
        const [type, title, message] = messages;
        const uids = await participantUids("requestParticipants", "requestId", request.requestId);
        await notifyEach(uids, { type, title, message, refs: requestRefs(request) });
    });

module.exports = { notifyDrive, notifyRequest, matchingDonorUids };
