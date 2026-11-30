const { db } = require("../config/firebase");
const { parseDonationDate, toApiDate } = require("./eligibility");

const generateDonorId = (year, number) => {
    return `VL-${year}-${String(number).padStart(4, "0")}`;
};

const generateManualUserId = (year, number) => {
    return `ML-${year}-${String(number).padStart(4, "0")}`;
};

const calculateNextEligibleDate = (lastDonationDate) => {
    if (!lastDonationDate) {
        return null;
    }

    const nextDate = new Date(lastDonationDate);

    nextDate.setMonth(nextDate.getMonth() + 3);

    return nextDate;
};

const recomputeDonorLastDonationDate = async (donorUid) => {
    const donorRef = db.collection("donors").doc(donorUid);
    const donorDoc = await donorRef.get();
    if (!donorDoc.exists) return null;

    const snapshot = await db
        .collection("donationRecords")
        .where("donorUid", "==", donorUid)
        .get();

    let latest = null;
    snapshot.docs.forEach((doc) => {
        const recordDate = parseDonationDate(doc.data().donationDate);
        if (recordDate && (!latest || recordDate > latest)) {
            latest = recordDate;
        }
    });

    const lastDonationDate =
        latest !== null
            ? toApiDate(latest)
            : donorDoc.data().lastDonationDate || null;
    const nextEligibleDonationDate =
        calculateNextEligibleDate(lastDonationDate);

    await donorRef.update({
        lastDonationDate,
        nextEligibleDonationDate,
    });

    return { lastDonationDate, nextEligibleDonationDate };
};

// A staff-imported donor who hasn't claimed their record in the app yet. They
// can't read in-app alerts, so they get no new-event SMS.
const isUnlinkedImport = (user = {}) =>
    user.registrationType === "imported";

module.exports = {
    isUnlinkedImport,
    generateDonorId,
    generateManualUserId,
    calculateNextEligibleDate,
    recomputeDonorLastDonationDate,
};