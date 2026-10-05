const { db, admin, FieldValue } = require("../config/firebase");
const { decorateProfile } = require("../helpers/nameHelpers");

// Ang feedback ay naka-imbak bilang isang dokumento bawat user sa
// `feedback/{uid}` collection. Ang mobile app ang nagpapasya kung
// kailangan pang bumukas ang rating/comment form: kapag may feedback na,
// ipinapakita nito na naka-submit na at pwede pang mag-resubmit.

// Ang Firestore Timestamp ay ibinabalik bilang ISO string para ma-parse
// nang tama ng mobile app at web portal (ang raw Timestamp object ay
// nagiging `{_seconds, _nanoseconds}` sa JSON at nagiging invalid date).
const serializeTimestamp = (value) =>
    value instanceof admin.firestore.Timestamp
        ? value.toDate().toISOString()
        : null;

const toApiFeedback = ({ id, ...data }) => ({
    uid: id,
    ...data,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
});

const getFeedback = async (uid) => {
    const feedbackDoc = await db.collection("feedback").doc(uid).get();

    if (!feedbackDoc.exists) {
        return null;
    }

    return toApiFeedback({ id: feedbackDoc.id, ...feedbackDoc.data() });
};

const saveFeedback = async (uid, { rating, comment }) => {
    const feedbackRef = db.collection("feedback").doc(uid);

    const userDoc = await db.collection("users").doc(uid).get();

    const userEmail = userDoc.exists ? userDoc.data().email : "";
    const userProfile = userDoc.exists
        ? decorateProfile(userDoc.data().profile)
        : {};

    const feedbackData = {
        uid,
        email: userEmail,
        fullName: userProfile.fullName || "",
        rating,
        comment: comment || "",
        updatedAt: FieldValue.serverTimestamp(),
    };

    const existing = await feedbackRef.get();

    if (existing.exists) {
        await feedbackRef.update(feedbackData);
    } else {
        await feedbackRef.set({
            ...feedbackData,
            createdAt: FieldValue.serverTimestamp(),
        });
    }

    const saved = await feedbackRef.get();

    return toApiFeedback({ id: saved.id, ...saved.data() });
};

const listFeedback = async () => {
    const snapshot = await db
        .collection("feedback")
        .orderBy("updatedAt", "desc")
        .get();

    return snapshot.docs.map((doc) =>
        toApiFeedback({ id: doc.id, ...doc.data() })
    );
};

module.exports = {
    getFeedback,
    saveFeedback,
    listFeedback,
};