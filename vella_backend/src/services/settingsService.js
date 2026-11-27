// Mobile Settings: notification preferences and account deletion requests.
// Leaderboard visibility uses the existing /rewards/me/leaderboard-opt-in.

const { db } = require("../config/firebase");
const { buildFullName } = require("../helpers/nameHelpers");
const { CATEGORIES, withDefaults } = require("../helpers/notificationPrefs");
const { notifySystemUsers } = require("./notificationService");

const httpError = (status, message) => Object.assign(new Error(message), { status });

const loadUser = async (uid) => {
    const doc = await db.collection("users").doc(uid).get();
    if (!doc.exists) throw httpError(404, "User profile not found.");
    return doc.data();
};

const settingsOf = (user) => ({
    notificationPrefs: withDefaults(user.notificationPrefs),
    leaderboardOptIn: user.leaderboardOptIn === true,
    deletionRequestedAt: user.deletionRequest?.requestedAt ?? null,
});

const getSettings = async (uid) => settingsOf(await loadUser(uid));

const updateNotificationPrefs = async (uid, prefs) => {
    if (!prefs || typeof prefs !== "object" || Array.isArray(prefs)) {
        throw httpError(400, "Invalid notification settings.");
    }
    const entries = Object.entries(prefs);
    if (entries.some(([key, value]) => !CATEGORIES.includes(key) || typeof value !== "boolean")) {
        throw httpError(400, "Invalid notification settings.");
    }
    const user = await loadUser(uid);
    const next = { ...withDefaults(user.notificationPrefs), ...prefs };
    await db.collection("users").doc(uid).update({ notificationPrefs: next });
    return settingsOf({ ...user, notificationPrefs: next });
};

// The donor asks to close their account. Staff process it; donation records
// stay as health records even after the account is closed.
const requestDeletion = async (uid, reason) => {
    if (reason != null && (typeof reason !== "string" || reason.length > 500)) {
        throw httpError(400, "Reason must be 500 characters or fewer.");
    }
    const user = await loadUser(uid);
    if (user.deletionRequest?.requestedAt) return settingsOf(user);
    const deletionRequest = {
        requestedAt: new Date().toISOString(),
        reason: reason?.trim() || null,
    };
    await db.collection("users").doc(uid).update({ deletionRequest });
    void notifySystemUsers({
        type: "account_deletion_requested",
        title: "Account deletion requested",
        message: `${buildFullName(user.profile) || user.email} asked to delete their VELLA account.`,
        refs: { uid },
    }).catch(() => {});
    return settingsOf({ ...user, deletionRequest });
};

const cancelDeletion = async (uid) => {
    const user = await loadUser(uid);
    await db.collection("users").doc(uid).update({ deletionRequest: null });
    return settingsOf({ ...user, deletionRequest: null });
};

module.exports = { getSettings, updateNotificationPrefs, requestDeletion, cancelDeletion };
