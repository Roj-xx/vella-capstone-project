const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const systemAdminAnyAuth = require("../middleware/systemAdminAnyAuth");

const {
    getAnalyticsReportController,
} = require("../controllers/analyticsController");

// Consolidated analytics/report endpoint used by the web portal's
// Reports & Analytics page. Accessible to system_user (web dashboard) and
// system_admin roles.
router.get(
    "/report",
    firebaseAuth,
    systemAdminAnyAuth,
    getAnalyticsReportController
);

module.exports = router;