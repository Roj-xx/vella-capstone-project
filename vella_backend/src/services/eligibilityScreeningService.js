// Per-user, per-event eligibility screening answers: users/{uid}/eligibilityScreenings/{kind}_{eventId}.
const { db, FieldValue } = require("../config/firebase");

const EMPTY = { answers: [], result: null, failedReason: null };
const KINDS = ["drive", "request"];
const RESULTS = ["eligible", "ineligible"];

const httpError = (status, message) => Object.assign(new Error(message), { status });

const ref = (uid, kind, eventId) => {
    if (!KINDS.includes(kind)) throw httpError(400, "kind must be drive or request.");
    if (typeof eventId !== "string" || !eventId || eventId.includes("/")) {
        throw httpError(400, "Invalid event id.");
    }
    return db.collection("users").doc(uid).collection("eligibilityScreenings").doc(`${kind}_${eventId}`);
};

const getScreening = async (uid, kind, eventId) => {
    const doc = await ref(uid, kind, eventId).get();
    if (!doc.exists) return { ...EMPTY };
    const { answers, result, failedReason } = doc.data();
    return { answers: answers || [], result: result ?? null, failedReason: failedReason ?? null };
};

const saveScreening = async (uid, kind, eventId, { answers, result = null, failedReason = null } = {}) => {
    const docRef = ref(uid, kind, eventId);
    if (!Array.isArray(answers) || answers.length > 20 || !answers.every((a) => typeof a === "boolean")) {
        throw httpError(400, "answers must be an array of up to 20 booleans.");
    }
    if (result !== null && !RESULTS.includes(result)) throw httpError(400, "result must be eligible, ineligible or null.");
    if (failedReason !== null && (typeof failedReason !== "string" || failedReason.length > 300)) {
        throw httpError(400, "failedReason must be a string of at most 300 characters or null.");
    }
    await docRef.set({ answers, result, failedReason, updatedAt: FieldValue.serverTimestamp() });
    return { answers, result, failedReason };
};

const resetScreening = async (uid, kind, eventId) => {
    await ref(uid, kind, eventId).delete();
};

module.exports = { getScreening, saveScreening, resetScreening };
