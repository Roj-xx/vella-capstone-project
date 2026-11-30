// Donor notification preferences (Settings). Pure rules, unit-tested.
// Anything not listed here (application status, recognition invitations,
// admin broadcasts) is always delivered.

const CATEGORIES = ["drives", "requests", "rewards", "learn", "reminders"];

const REWARD_TYPES = new Set([
    "donation_recorded",
    "referral_completed",
    "level_up",
    "badge_unlocked",
    "gallooner_eligible",
    "donation_thank_you",
]);

const categoryOf = (type = "") => {
    if (type.startsWith("drive_")) return "drives";
    if (type.startsWith("request_")) return "requests";
    if (REWARD_TYPES.has(type)) return "rewards";
    if (type === "learn_content_published") return "learn";
    if (type === "eligibility_reminder") return "reminders";
    return null;
};

// Urgent requests that match the donor always get through (safety).
const isMuted = (prefs, type, refs = {}) => {
    const category = categoryOf(type);
    if (!category || (category === "requests" && refs.urgent)) return false;
    return prefs?.[category] === false;
};

// Missing categories default to on.
const withDefaults = (prefs = {}) =>
    Object.fromEntries(CATEGORIES.map((key) => [key, prefs[key] !== false]));

module.exports = { CATEGORIES, categoryOf, isMuted, withDefaults };
