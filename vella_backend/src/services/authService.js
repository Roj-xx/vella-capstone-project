const { admin, db } = require("../config/firebase");

// Checks whether an email is already taken, either by an existing profile in
// the users collection OR by an existing Firebase Auth account. The latter
// catches accounts that have an Auth credential but no Firestore profile yet
// (e.g. an interrupted registration or a system_admin/system_user created via
// Firebase), so a single email can never be registered twice.
const isEmailRegistered = async (email) => {
    const emailKey = email.trim().toLowerCase();

    const snapshot = await db
        .collection("users")
        .where("email", "==", emailKey)
        .limit(1)
        .get();

    if (!snapshot.empty) {
        return true;
    }

    try {
        await admin.auth().getUserByEmail(emailKey);
        return true;
    } catch (error) {
        if (error && error.code === "auth/user-not-found") {
            return false;
        }
        throw error;
    }
};

module.exports = {
    isEmailRegistered,
};
