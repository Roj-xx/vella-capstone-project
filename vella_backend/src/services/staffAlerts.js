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
} = require("../helpers/alertRules");
const { notifySystemUsers } = require("./notificationService");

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

const checkStaffAlerts = async (now = Date.now()) => {
    if (now - lastCheck < CHECK_EVERY_MS) return;
    lastCheck = now;
    const today = manilaDay(new Date(now));
    await Promise.all([checkLowCollection(today), checkLowTurnout(today)]);
};

const checkStaffAlertsSafe = () => {
    void checkStaffAlerts().catch((error) => console.error("staff alert check failed", error));
};

module.exports = { checkStaffAlertsSafe };
