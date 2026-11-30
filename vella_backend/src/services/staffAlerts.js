// Staff alerts for low collection and low turnout (SRS 12.4). There is no
// scheduler, so checks run when staff use the portal (throttled) and each
// alert is created once, keyed in the staffAlerts collection.

const { db, FieldValue } = require("../config/firebase");
const { batchFetchDocs } = require("../helpers/firestoreBatch");
const { toDay } = require("../helpers/rewardRules");
const {
    LOW_UNITS,
    LOW_COLLECTION_FROM_DAY,
    lowBloodTypes,
    isLowTurnout,
    eligibilityReminderDue,
    donationThanksDue,
} = require("../helpers/alertRules");
const { notifySystemUsers, notifyUser } = require("./notificationService");
const { closeMonthIfDue } = require("./analyticsService");
const { USER_ROLE, DONOR_STATUS, ACCOUNT_STATUS } = require("../constants/enums");

const CHECK_EVERY_MS = 10 * 60 * 1000;

let lastCheck = 0;

const manilaDay = (date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

// True the first time a key is seen.
const createOnce = async (key) => {
    try {
        await db.collection("staffAlerts").doc(key).create({ createdAt: FieldValue.serverTimestamp() });
        return true;
    } catch (error) {
        if (error.code === 6) return false; // ALREADY_EXISTS
        throw error;
    }
};

const checkLowCollection = async (today) => {
    if (Number(today.slice(8, 10)) < LOW_COLLECTION_FROM_DAY) return;
    const month = today.slice(0, 7);
    const snapshot = await db.collection("donationRecords").get();
    const records = snapshot.docs
        .map((doc) => doc.data())
        .filter((r) => r.bloodStatus !== "deferred" && String(toDay(r.donationDate)).startsWith(month));
    const donors = await batchFetchDocs("donors", [...new Set(records.map((r) => r.donorUid))]);
    const units = {};
    records.forEach((r) => {
        const type = donors[r.donorUid]?.bloodType;
        if (type) units[type] = (units[type] || 0) + 1;
    });

    const newlyLow = [];
    for (const type of lowBloodTypes(units)) {
        if (await createOnce(`low-collection-${month}-${type}`)) newlyLow.push(type);
    }
    if (newlyLow.length) {
        await notifySystemUsers({
            type: "low_collection",
            title: "Low blood collection this month",
            message: `${newlyLow.join(", ")} ${newlyLow.length === 1 ? "has" : "have"} ${LOW_UNITS} or fewer units collected this month. Consider a targeted drive or request.`,
            refs: { month },
        });
    }
};

const checkLowTurnout = async (today) => {
    const [drives, requests] = await Promise.all([
        db.collection("donationDrives").where("status", "in", ["upcoming", "rescheduled"]).get(),
        db.collection("bloodRequests").where("status", "in", ["upcoming", "rescheduled"]).get(),
    ]);
    const items = [
        ...drives.docs.map((doc) => ({ kind: "drive", id: doc.id, ...doc.data() })),
        ...requests.docs.map((doc) => ({ kind: "request", id: doc.id, ...doc.data() })),
    ].filter((item) => isLowTurnout(item, today));

    for (const item of items) {
        if (!(await createOnce(`low-turnout-${item.kind}-${item.id}`))) continue;
        await notifySystemUsers({
            type: "low_turnout",
            title: `Low registrations for a ${item.kind === "drive" ? "donation drive" : "blood request"}`,
            message: `${item.title} has ${item.registeredCount || 0} of ${item.targetDonors} donors registered and starts on ${toDay(item.driveDate || item.requestDate)}.`,
            refs: item.kind === "drive" ? { driveId: item.id } : { requestId: item.id },
        });
    }
};

// "You can donate again" reminders for verified donors (SRS 12.3). Runs on the
// same trigger as the staff checks; each reminder is sent once per date.
const checkEligibilityReminders = async (today) => {
    const snapshot = await db.collection("donors").get();
    const due = snapshot.docs
        .map((doc) => ({ uid: doc.id, next: eligibilityReminderDue(doc.data().lastDonationDate, today) }))
        .filter((donor) => donor.next);
    if (!due.length) return;
    const users = await batchFetchDocs("users", due.map((donor) => donor.uid));
    for (const { uid, next } of due) {
        const user = users[uid];
        if (
            user?.role !== USER_ROLE.USER ||
            user.donorStatus !== DONOR_STATUS.VERIFIED ||
            (user.accountStatus && user.accountStatus !== ACCOUNT_STATUS.ACTIVE)
        ) continue;
        if (!(await createOnce(`eligible-${uid}-${next}`))) continue;
        await notifyUser(uid, {
            type: "eligibility_reminder",
            title: "You can donate again",
            message: `It has been 3 months since your last donation. You are eligible to donate again from ${next}. Check upcoming drives and blood requests.`,
            refs: {},
        }).catch(() => {});
    }
};

// Feel-good thank-you the day after a donation is collected (deferred included:
// the wording is "may have", and the blood result may not be known yet).
const checkDonationThanks = async (today) => {
    const snapshot = await db.collection("donationRecords").get();
    const due = snapshot.docs
        .map((doc) => ({ id: doc.id, uid: doc.data().donorUid, date: doc.data().donationDate }))
        .filter((record) => record.uid && donationThanksDue(record.date, today));
    if (!due.length) return;
    const users = await batchFetchDocs("users", [...new Set(due.map((record) => record.uid))]);
    for (const { id, uid } of due) {
        const user = users[uid];
        if (user?.role !== USER_ROLE.USER || (user.accountStatus && user.accountStatus !== ACCOUNT_STATUS.ACTIVE)) continue;
        if (!(await createOnce(`thanks-${id}`))) continue;
        await notifyUser(uid, {
            type: "donation_thank_you",
            title: "Lifesaver alert!",
            message: "Your recent donation may have saved a life. Thank you for being a VELLA donor, and we hope to see you again when you're eligible.",
            refs: {},
        }).catch(() => {});
    }
};

// Freezes last month's report once it is due (see analyticsService).
const checkMonthClose = async (today) => {
    const [year, month] = today.split("-").map(Number);
    const previous = new Date(Date.UTC(year, month - 2, 1));
    await closeMonthIfDue(previous.getUTCFullYear(), previous.getUTCMonth());
};

const checkStaffAlerts = async (now = Date.now()) => {
    if (now - lastCheck < CHECK_EVERY_MS) return;
    lastCheck = now;
    const today = manilaDay(new Date(now));
    await Promise.all([
        checkLowCollection(today),
        checkLowTurnout(today),
        checkEligibilityReminders(today),
        checkDonationThanks(today),
        checkMonthClose(today),
    ]);
};

const checkStaffAlertsSafe = () => {
    void checkStaffAlerts().catch((error) => console.error("staff alert check failed", error));
};

module.exports = { checkStaffAlertsSafe };
