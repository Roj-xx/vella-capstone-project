const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const systemAdminAnyAuth = require("../middleware/systemAdminAnyAuth");

const {
    submitFeedback,
    getMyFeedback,
    listFeedbackByAdmin,
} = require("../controllers/feedbackController");

// Mobile user: submit feedback.
router.post(
    "/",
    firebaseAuth,
    submitFeedback
);

// Mobile user: fetch my own feedback (status shown in the app).
router.get(
    "/mine",
    firebaseAuth,
    getMyFeedback
);

// Web portal (system_user) + system admin: view all feedback.
router.get(
    "/admin",
    firebaseAuth,
    systemAdminAnyAuth,
    listFeedbackByAdmin
);

module.exports = router;