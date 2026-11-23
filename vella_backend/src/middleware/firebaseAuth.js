const { admin, db } = require("../config/firebase");
const { errorResponse } = require("../helpers/response");
const { ACCOUNT_STATUS } = require("../constants/enums");

const firebaseAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return errorResponse(res, 401, "Authentication token is missing.");
    }

    const token = authHeader.split("Bearer ")[1];

    try {
        req.user = await admin.auth().verifyIdToken(token);
    } catch (error) {
        return errorResponse(res, 401, "Invalid or expired authentication token.");
    }

    try {
        // Loaded once here so role middleware doesn't read it again. May be
        // null during registration (profile not created yet).
        const userDoc = await db.collection("users").doc(req.user.uid).get();
        req.account = userDoc.exists ? userDoc.data() : null;
    } catch (error) {
        console.error("firebaseAuth: failed to load account", error);
        return errorResponse(res, 500, "Something went wrong.");
    }

    if (
        req.account?.accountStatus &&
        req.account.accountStatus !== ACCOUNT_STATUS.ACTIVE
    ) {
        return errorResponse(
            res,
            403,
            "This account has been deactivated. Please contact the administrator."
        );
    }

    next();
};

module.exports = firebaseAuth;
