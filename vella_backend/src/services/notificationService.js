const { admin, db, FieldValue } = require("../config/firebase");
const { DONOR_STATUS } = require("../constants/enums");
const { buildFullName } = require("../helpers/nameHelpers");
const { categoryOf, isMuted } = require("../helpers/notificationPrefs");

// ---------------------------------------------------------------------------
// Notification feature (add-on — self-contained, no behavior change elsewhere).
//
// Notifications live in an index-free per-user subcollection so every client
// reads/writes exactly its own data and Firestore never needs a composite
// index:
//     users/{uid}/notifications/{id}
//         { type, title, message, refs: { donorUserId }, isRead, createdAt }
//
// Delivery:
//   1. An in-app doc is written per recipient (Web admins get fanned-out docs
//      for pending/incomplete applications; the mobile donor gets a doc for
//      approve/reject).
//   2. FCM push is attempted per recipient (Android + Chrome share the same
//      FCM project). Push is ALWAYS fire-and-forget — a push failure never
//      throws so it can never break the calling flow.
// ---------------------------------------------------------------------------

const NOTIFICATION_TYPES = {
    NEW_APPLICATION: "new_application",
    APPLICATION_INCOMPLETE: "application_incomplete",
    APPLICATION_APPROVED: "application_approved",
    APPLICATION_REJECTED: "application_rejected",
    ANNOUNCEMENT: "announcement",
};

const SYSTEM_ROLES = ["system_user"];

const SYSTEM_USER_NAMES = {
    [NOTIFICATION_TYPES.NEW_APPLICATION]: {
        title: "New donor application",
        makeMessage: (name) =>
            `${name} has a pending donor application.`,
    },
    [NOTIFICATION_TYPES.APPLICATION_INCOMPLETE]: {
        title: "Incomplete donor application",
        makeMessage: (name) =>
            `${name} started a donor application but hasn't finished it yet.`,
    },
};

// Maximum recipients per FCM multicast send (FCM limit is 500).
const FCM_MULTICAST_CHUNK = 500;

const waitForServerTimestamp = (docRef) => docRef.get();

/**
 * Writes one in-app notification doc for a single recipient and fire-and-forget
 * sends an FCM push to that recipient's registered devices.
 */
const notifyUser = async (recipientUid, { type, title, message, refs }) => {
    if (!recipientUid) return;

    // Respect the donor's notification settings for optional categories.
    if (categoryOf(type)) {
        const user = await db.collection("users").doc(recipientUid).get();
        if (isMuted(user.data()?.notificationPrefs, type, refs)) return;
    }

    const notificationRef = db
        .collection("users")
        .doc(recipientUid)
        .collection("notifications")
        .doc();

    await notificationRef.set({
        type,
        title,
        message,
        refs: refs || {},
        isRead: false,
        createdAt: FieldValue.serverTimestamp(),
    });

    // Refresh so the doc carries a concrete server timestamp (used as the
    // "before" cursor by clients).
    await waitForServerTimestamp(notificationRef);

    // Fire-and-forget — push is best-effort.
    sendPushToUid(recipientUid, { type, title, message, refs }).catch(
        () => {}
    );
};

/**
 * Fans out an in-app notification to every system user (web portal admins),
 * e.g. "a donor application is now pending/incomplete".
 */
const notifySystemUsers = async ({ type, title, message, refs }) => {
    let snapshot;
    try {
        snapshot = await db
            .collection("users")
            .where("role", "in", SYSTEM_ROLES)
            .get();
    } catch (error) {
        // If the fan-out query ever fails, never break the calling flow.
        return;
    }

    const writes = [];
    snapshot.forEach((doc) => {
        if (doc.id) {
            writes.push(
                notifyUser(doc.id, { type, title, message, refs }).catch(
                    () => {}
                )
            );
        }
    });

    await Promise.all(writes);
};

// Silent data push so open apps refetch events. Not an alert; goes to everyone.
const sendSilentRefresh = async () => {
    try {
        await admin.messaging().send({
            topic: "events",
            data: { type: "events_changed" },
        });
    } catch (error) {
        console.error("sendSilentRefresh failed", error);
    }
};

/**
 * Fans out an in-app notification to every mobile app user
 * (e.g. a system admin broadcast about a new app version).
 */
const notifyAllMobileUsers = async ({ type, title, message, refs }) => {
    let snapshot;
    try {
        snapshot = await db
            .collection("users")
            .where("role", "==", "mobile_user")
            .get();
    } catch (error) {
        // If the fan-out query ever fails, never break the calling flow.
        return;
    }

    const writes = [];
    snapshot.forEach((doc) => {
        if (doc.id) {
            writes.push(
                notifyUser(doc.id, { type, title, message, refs }).catch(
                    () => {}
                )
            );
        }
    });

    await Promise.all(writes);
};

// --- Trigger helpers (called by the existing domain services) -------------

const notifyApplicationIncomplete = (uid) => {
    return notifyFromUserProfile(uid, {
        type: NOTIFICATION_TYPES.APPLICATION_INCOMPLETE,
        config: SYSTEM_USER_NAMES[NOTIFICATION_TYPES.APPLICATION_INCOMPLETE],
        audience: "system",
        refs: { donorUserId: uid },
    });
};

const notifyApplicationPending = (uid) => {
    return notifyFromUserProfile(uid, {
        type: NOTIFICATION_TYPES.NEW_APPLICATION,
        config: SYSTEM_USER_NAMES[NOTIFICATION_TYPES.NEW_APPLICATION],
        audience: "system",
        refs: { donorUserId: uid },
    });
};

/**
 * Tinatawag sa sandaling "matapos" ng registrant ang registration NANG WALANG
 * donor info (Skip for Now). Papadala lang ng "incomplete application" notice
 * sa mga system users HABANG ang status ay INCOMPLETE pa — kapag lumipat na
 * ito sa pending/verified/rejected, walang gagawin (no-op). Sa ganitong paraan
 * ay isang beses lang magpapaalam, at hindi rin magpo-fire kapag nag-submit
 * agad ng donor info (na siyang ha-handle ng pending notification).
 */
const notifyApplicationIncompleteIfStillIncomplete = async (uid) => {
    if (!uid) return;

    const userDoc = await db.collection("users").doc(uid).get();
    if (!userDoc.exists) return;

    const donorStatus = userDoc.data().donorStatus;

    if (donorStatus !== DONOR_STATUS.INCOMPLETE) return;

    await notifyApplicationIncomplete(uid);
};

const notifyApplicationApproved = (uid) => {
    return notifyFromUserProfile(uid, {
        type: NOTIFICATION_TYPES.APPLICATION_APPROVED,
        title: "Application approved",
        makeMessage: (name) =>
            name
                ? `Congratulations, ${name}! Your donor application has been approved.`
                : "Congratulations! Your donor application has been approved.",
        audience: "user",
        refs: { donorUserId: uid },
    });
};

const notifyApplicationRejected = (uid) => {
    return notifyFromUserProfile(uid, {
        type: NOTIFICATION_TYPES.APPLICATION_REJECTED,
        title: "Application update",
        makeMessage: (name) =>
            name
                ? `Your donor application was not approved. Please review the feedback in the portal.`
                : "Your donor application was not approved. Please review the feedback in the portal.",
        audience: "user",
        refs: { donorUserId: uid },
    });
};

const notifyFromUserProfile = async (uid, { type, config, title, makeMessage, audience, refs }) => {
    if (!uid) return;

    let name = "";
    try {
        const userDoc = await db.collection("users").doc(uid).get();
        name = buildFullName(userDoc.data()?.profile);
    } catch (error) {
        // Name is cosmetic — don't fail the notification on a read hiccup.
    }

    const finalTitle = title || config?.title;
    const finalMessage = makeMessage
        ? makeMessage(name)
        : config?.makeMessage(name || "A donor");

    if (audience === "system") {
        await notifySystemUsers({
            type,
            title: finalTitle,
            message: finalMessage,
            refs,
        });
    } else {
        await notifyUser(uid, {
            type,
            title: finalTitle,
            message: finalMessage,
            refs,
        });
    }
};

// --- Reads / mutations (used by the REST routes) -----------------------------

const getNotifications = async (uid, { limit = 50, before } = {}) => {
    const collectionRef = db
        .collection("users")
        .doc(uid)
        .collection("notifications");

    let query = collectionRef.orderBy("createdAt", "desc").limit(limit);

    if (before) {
        const beforeDate = new Date(before);
        if (!Number.isNaN(beforeDate.getTime())) {
            query = query.startAfter(beforeDate);
        }
    }

    const snapshot = await query.get();

    const items = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt:
            doc.data().createdAt instanceof admin.firestore.Timestamp
                ? doc.data().createdAt.toDate().toISOString()
                : null,
    }));

    let unreadCount = 0;
    try {
        const unreadSnapshot = await collectionRef
            .where("isRead", "==", false)
            .get();
        unreadCount = unreadSnapshot.size;
    } catch (error) {
        unreadCount = items.filter((item) => !item.isRead).length;
    }

    return { items, unreadCount };
};

const markNotificationRead = async (uid, notificationId) => {
    if (!notificationId) {
        const error = new Error("Notification id is required.");
        error.statusCode = 400;
        throw error;
    }

    const notificationRef = db
        .collection("users")
        .doc(uid)
        .collection("notifications")
        .doc(notificationId);

    const doc = await notificationRef.get();

    if (!doc.exists) {
        const error = new Error("Notification not found.");
        error.statusCode = 404;
        throw error;
    }

    if (doc.data().isRead) return;

    await notificationRef.update({
        isRead: true,
    });
};

const markAllNotificationsRead = async (uid) => {
    const collectionRef = db
        .collection("users")
        .doc(uid)
        .collection("notifications");

    const snapshot = await collectionRef
        .where("isRead", "==", false)
        .get();

    if (snapshot.size === 0) return;

    const batch = db.batch();
    snapshot.forEach((doc) => {
        batch.update(collectionRef.doc(doc.id), { isRead: true });
    });

    await batch.commit();
};

const deleteNotification = async (uid, notificationId) => {
    if (!notificationId) {
        const error = new Error("Notification id is required.");
        error.statusCode = 400;
        throw error;
    }

    const notificationRef = db
        .collection("users")
        .doc(uid)
        .collection("notifications")
        .doc(notificationId);

    const doc = await notificationRef.get();

    if (!doc.exists) {
        const error = new Error("Notification not found.");
        error.statusCode = 404;
        throw error;
    }

    await notificationRef.delete();
};

const setDeviceToken = async (uid, token, { remove = false } = {}) => {
    if (!token || typeof token !== "string" || !token.trim()) {
        const error = new Error("FCM token is required.");
        error.statusCode = 400;
        throw error;
    }

    const userRef = db.collection("users").doc(uid);

    if (remove) {
        await userRef.update({
            fcmTokens: FieldValue.arrayRemove(token.trim()),
        });
    } else {
        await userRef.update({
            fcmTokens: FieldValue.arrayUnion(token.trim()),
        });
    }
};

// --- FCM push (best-effort, never throws) ------------------------------------

const sendPushToUid = async (uid, { type, title, message, refs }) => {
    if (!uid) return;

    let userDoc;
    try {
        userDoc = await db.collection("users").doc(uid).get();
    } catch (error) {
        return;
    }

    if (!userDoc.exists) return;

    const tokens = Array.isArray(userDoc.data().fcmTokens)
        ? userDoc.data().fcmTokens
        : [];

    const validTokens = tokens.filter(
        (token) => typeof token === "string" && token.trim()
    );

    if (validTokens.length === 0) return;

    const notificationPayload = {
        title,
        body: message,
    };

    const dataPayload = {
        type: String(type),
        donorUserId: String(refs?.donorUserId || uid),
        url: String(refs?.url || ""),
    };

    const invalidTokens = [];

    for (let i = 0; i < validTokens.length; i += FCM_MULTICAST_CHUNK) {
        const chunk = validTokens.slice(i, i + FCM_MULTICAST_CHUNK);

        try {
            const response = await admin.messaging().sendEachForMulticast({
                tokens: chunk,
                notification: notificationPayload,
                data: dataPayload,
            });

            response.responses.forEach((res, index) => {
                if (res.error) {
                    const code = res.error.code;
                    if (
                        code === "messaging/registration-token-not-registered" ||
                        code === "messaging/invalid-registration-token"
                    ) {
                        invalidTokens.push(chunk[index]);
                    }
                }
            });
        } catch (error) {
            // System-level FCM errors (not-yet-enabled Cloud Messaging, etc.)
            // are ignored — in-app notifications still work.
            return;
        }
    }

    if (invalidTokens.length > 0) {
        try {
            await db
                .collection("users")
                .doc(uid)
                .update({
                    fcmTokens: FieldValue.arrayRemove(...invalidTokens),
                });
        } catch (error) {
            // Cleanup is best-effort too.
        }
    }
};

module.exports = {
    NOTIFICATION_TYPES,
    notifyUser,
    notifySystemUsers,
    notifyAllMobileUsers,
    notifyApplicationIncomplete,
    notifyApplicationIncompleteIfStillIncomplete,
    notifyApplicationPending,
    notifyApplicationApproved,
    notifyApplicationRejected,
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    setDeviceToken,
    sendPushToUid,
    sendSilentRefresh,
};