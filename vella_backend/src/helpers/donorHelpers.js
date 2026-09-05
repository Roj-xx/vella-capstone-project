const { db } = require("../config/firebase");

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

const parseDonationDate = (value) => {
    if (!value) return null;

    const trimmed =
        typeof value === "string" ? value.trim() : String(value ?? "");
    if (!trimmed) return null;

    const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
    if (mdy) {
        const parsed = new Date(
            Number(mdy[3]),
            Number(mdy[1]) - 1,
            Number(mdy[2])
        );
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toApiDate = (date) => {
    if (!date) return null;

    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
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

module.exports = {
    generateDonorId,
    generateManualUserId,
    calculateNextEligibleDate,
    recomputeDonorLastDonationDate,
};