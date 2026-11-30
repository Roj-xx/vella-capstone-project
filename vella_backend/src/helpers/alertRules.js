// Pure staff-alert rules (no Firestore) so they can be unit-tested.

const { toDay } = require("./rewardRules");
const { parseDonationDate, toApiDate } = require("./eligibility");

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

const REMINDER_WINDOW_DAYS = 7;

// The donor's next eligible date ("YYYY-MM-DD", 3 months after the last
// donation) when a reminder is due today: on or up to 7 days after that date.
// Older dates are skipped so a first run doesn't flood everyone.
const eligibilityReminderDue = (lastDonationDate, today) => {
    const last = parseDonationDate(lastDonationDate);
    if (!last) return null;
    const next = toApiDate(new Date(last.getFullYear(), last.getMonth() + 3, last.getDate()));
    const daysSince = (new Date(`${today}T00:00:00Z`) - new Date(`${next}T00:00:00Z`)) / 86400000;
    return daysSince >= 0 && daysSince <= REMINDER_WINDOW_DAYS ? next : null;
};

// A thank-you is due 1 to 3 days after the donation date. The window covers
// days when nobody opened the portal; older donations are skipped.
const donationThanksDue = (donationDate, today) => {
    const day = toDay(donationDate);
    if (!day) return false;
    const days = (new Date(`${today}T00:00:00Z`) - new Date(`${day}T00:00:00Z`)) / 86400000;
    return days >= 1 && days <= 3;
};

module.exports = {
    donationThanksDue,
    LOW_UNITS,
    LOW_COLLECTION_FROM_DAY,
    lowBloodTypes,
    isLowTurnout,
    eligibilityReminderDue,
};
