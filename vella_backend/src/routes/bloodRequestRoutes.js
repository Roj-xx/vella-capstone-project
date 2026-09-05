const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    createRequest,
    getRequests,
    getRequest,
    updateRequest,
    scheduleRequest,
    startRequest,
    completeRequest,
    postponeRequest,
    cancelRequest,
} = require("../controllers/bloodRequestController");

router.post(
    "/",
    firebaseAuth,
    adminAuth,
    createRequest
);

router.get(
    "/",
    firebaseAuth,
    getRequests
);

router.get(
    "/:requestId",
    firebaseAuth,
    getRequest
);

router.put(
    "/:requestId",
    firebaseAuth,
    adminAuth,
    updateRequest
);

router.patch(
    "/:requestId/schedule",
    firebaseAuth,
    adminAuth,
    scheduleRequest
);

router.patch(
    "/:requestId/start",
    firebaseAuth,
    adminAuth,
    startRequest
);

router.patch(
    "/:requestId/complete",
    firebaseAuth,
    adminAuth,
    completeRequest
);

router.patch(
    "/:requestId/postpone",
    firebaseAuth,
    adminAuth,
    postponeRequest
);

router.patch(
    "/:requestId/cancel",
    firebaseAuth,
    adminAuth,
    cancelRequest
);

module.exports = router;