// Pure staff-alert rules (no Firestore) so they can be unit-tested.

const { toDay } = require("./rewardRules");

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const LOW_UNITS = 4; // Same "Low" rule as the web Reports page.
const LOW_COLLECTION_FROM_DAY = 22; // Warn only as the month closes.
const TURNOUT_WINDOW_DAYS = 3;
const LOW_TURNOUT_RATIO = 0.5;
const lowBloodTypes = (unitsByType) =>
    BLOOD_TYPES.filter((type) => (unitsByType[type] || 0) <= LOW_UNITS);

const isLowTurnout = (item, today, now = new Date(`${today}T00:00:00+08:00`)) => {
    const date = toDay(item.driveDate || item.requestDate);
    if (!date || !item.targetDonors) return false;
    const days = (new Date(`${date}T00:00:00+08:00`) - now) / 86400000;
    return (
        days >= 0 &&
        days <= TURNOUT_WINDOW_DAYS &&
        (item.registeredCount || 0) < item.targetDonors * LOW_TURNOUT_RATIO
    );
};

module.exports = { LOW_UNITS, LOW_COLLECTION_FROM_DAY, lowBloodTypes, isLowTurnout };
