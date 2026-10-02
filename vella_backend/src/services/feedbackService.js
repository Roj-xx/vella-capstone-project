const { db, FieldValue } = require("../config/firebase");
const { decorateProfile } = require("../helpers/nameHelpers");

// Ang feedback ay naka-imbak bilang isang dokumento bawat user sa
// `feedback/{uid}` collection. Ang mobile app ang nagpapasya kung
// kailangan pang bumukas ang rating/comment form: kapag may feedback na,
// ipinapakita nito na naka-submit na at pwede pang mag-resubmit.
const getFeedback = async (uid) => {
    const feedbackDoc = await db.collection("feedback").doc(uid).get();

    if (!feedbackDoc.exists) {
        return null;
    }

    return {
        uid: feedbackDoc.id,
        ...feedbackDoc.data(),
    };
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

    return {
        uid: saved.id,
        ...saved.data(),
    };
};

const listFeedback = async () => {
    const snapshot = await db
        .collection("feedback")
        .orderBy("updatedAt", "desc")
        .get();

    return snapshot.docs.map((doc) => ({
        uid: doc.id,
        ...doc.data(),
    }));
};

module.exports = {
    getFeedback,
    saveFeedback,
    listFeedback,
};