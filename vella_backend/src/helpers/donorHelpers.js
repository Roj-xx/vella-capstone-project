const { db } = require("../config/firebase");
const { parseDonationDate, toApiDate } = require("./eligibility");
const { normalizeDateOfBirth } = require("../services/accountLinkService");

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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// A real calendar date that is not in the future (ISO, or MM/DD/YYYY as the app sends).
const isRealPastDate = (raw) => {
    const value = normalizeDateOfBirth(raw);
    if (!ISO_DATE.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date <= new Date();
};

// Only the server decides a birthdate is verified: a new, valid dateOfBirth
// saved by the donor or an admin. An explicit dateOfBirthVerified:true from the
// client counts only together with a dateOfBirth in the same request, and only
// for a record that is still unverified. Mutates and returns updatedProfile.
const applyBirthdateVerification = (currentProfile = {}, updatedProfile, data = {}) => {
    if (data.dateOfBirth === undefined || !isRealPastDate(data.dateOfBirth)) return updatedProfile;
    const changed = normalizeDateOfBirth(data.dateOfBirth) !== normalizeDateOfBirth(currentProfile.dateOfBirth);
    const confirmsPlaceholder = data.dateOfBirthVerified === true && currentProfile.dateOfBirthVerified === false;
    if (changed || confirmsPlaceholder) updatedProfile.dateOfBirthVerified = true;
    return updatedProfile;
};

module.exports = {
    applyBirthdateVerification,
    isUnlinkedImport,
    generateDonorId,
    generateManualUserId,
    calculateNextEligibleDate,
    recomputeDonorLastDonationDate,
};