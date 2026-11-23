const { errorResponse } = require("../helpers/response");

// Use after firebaseAuth, which loads req.account and blocks inactive accounts.
const requireRole = (...roles) => (req, res, next) => {
    if (!req.account) {
        return errorResponse(res, 404, "User profile not found.");
    }

    if (!roles.includes(req.account.role)) {
        return errorResponse(res, 403, "Access denied.");
    }

    next();
};

module.exports = requireRole;
