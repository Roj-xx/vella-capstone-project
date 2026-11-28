// Demo-mode switch: while on, event emails/notifications go only to one recipient.
const { db } = require("../config/firebase");

const DEFAULTS = { demoMode: true, demoRecipientUid: null, demoRecipientEmail: null };

const httpError = (status, message) => Object.assign(new Error(message), { status });

const ref = () => db.collection("system").doc("settings");

const getSystemSettings = async () => {
    const doc = await ref().get();
    return { ...DEFAULTS, ...(doc.exists ? doc.data() : {}) };
};

const updateSystemSettings = async ({ demoMode, demoRecipientEmail } = {}) => {
    const patch = {};

    if (demoMode !== undefined) {
        if (typeof demoMode !== "boolean") throw httpError(400, "demoMode must be true or false.");
        patch.demoMode = demoMode;
    }

    if (demoRecipientEmail !== undefined) {
        const email = typeof demoRecipientEmail === "string" ? demoRecipientEmail.trim().toLowerCase() : "";
        if (demoRecipientEmail !== null && typeof demoRecipientEmail !== "string") {
            throw httpError(400, "demoRecipientEmail must be a string.");
        }
        if (!email) {
            patch.demoRecipientUid = null;
            patch.demoRecipientEmail = null;
        } else {
            const snap = await db.collection("users").where("email", "==", email).get();
            if (snap.empty) throw httpError(400, `No user found with email ${email}.`);
            patch.demoRecipientUid = snap.docs[0].id;
            patch.demoRecipientEmail = email;
        }
    }

    if (Object.keys(patch).length) await ref().set(patch, { merge: true });
    return getSystemSettings();
};

module.exports = { getSystemSettings, updateSystemSettings };
