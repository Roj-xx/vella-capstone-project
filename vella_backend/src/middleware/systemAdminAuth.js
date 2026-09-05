const { db } = require("../config/firebase");
const { errorResponse } = require("../helpers/response");

const systemAdminAuth = async (req, res, next) => {
    try {
        const { uid } = req.user;

        const userDoc = await db.collection("users").doc(uid).get();

        if (!userDoc.exists) {
            return errorResponse(res, 404, "User profile not found.");
        }

        const user = userDoc.data();

        if (user.role !== "system_admin") {
            return errorResponse(res, 403, "Access denied.");
        }

        next();
    } catch (error) {
        return errorResponse(res, 500, error.message);
    }
};

module.exports = systemAdminAuth;