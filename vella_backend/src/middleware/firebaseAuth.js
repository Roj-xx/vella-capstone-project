const { admin } = require("../config/firebase");
const { errorResponse } = require("../helpers/response");

const firebaseAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return errorResponse(res, 401, "Authentication token is missing.");
        }

        const token = authHeader.split("Bearer ")[1];

        const decodedToken = await admin.auth().verifyIdToken(token);

        req.user = decodedToken;

        next();
    } catch (error) {
        return errorResponse(res, 401, "Invalid or expired authentication token.");
    }
};

module.exports = firebaseAuth;