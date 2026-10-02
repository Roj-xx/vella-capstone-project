const { db } = require("../config/firebase");
const { errorResponse } = require("../helpers/response");

// Gini-grant nito ang access sa parehong `system_user` (web portal admin)
// at `system_admin` (super-admin) — ginagamit sa admin feedback endpoints.
const systemAdminAnyAuth = async (req, res, next) => {
    try {
        const { uid } = req.user;

        const userDoc = await db.collection("users").doc(uid).get();

        if (!userDoc.exists) {
            return errorResponse(res, 404, "User profile not found.");
        }

        const user = userDoc.data();

        if (user.role !== "system_user" && user.role !== "system_admin") {
            return errorResponse(res, 403, "Access denied.");
        }

        next();
    } catch (error) {
        return errorResponse(res, 500, error.message);
    }
};

module.exports = systemAdminAnyAuth;