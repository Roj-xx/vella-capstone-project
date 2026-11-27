const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const systemAdminAuth = require("../middleware/systemAdminAuth");

const {
    createUser,
    listUsers,
    updateUser,
} = require("../controllers/systemAdminController");
const { listAuditLogs } = require("../services/auditLogService");
const { successResponse, errorResponse } = require("../helpers/response");

router.post(
    "/system-users",
    firebaseAuth,
    systemAdminAuth,
    createUser
);

router.get(
    "/system-users",
    firebaseAuth,
    systemAdminAuth,
    listUsers
);

router.put(
    "/system-users/:uid",
    firebaseAuth,
    systemAdminAuth,
    updateUser
);

// Activity log (access log) — system admin only, read-only.
router.get("/audit-logs", firebaseAuth, systemAdminAuth, async (req, res) => {
    try {
        const data = await listAuditLogs({ before: req.query.before });
        return successResponse(res, 200, "Activity log retrieved successfully.", data);
    } catch (error) {
        if (error.status) return errorResponse(res, error.status, error.message);
        console.error(error);
        return errorResponse(res, 500, "Something went wrong.");
    }
});

module.exports = router;