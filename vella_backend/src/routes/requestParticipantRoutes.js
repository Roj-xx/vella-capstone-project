const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    joinRequest,
    cancelParticipation,
    getParticipants,
    addParticipant,
    updateAttendanceStatus,
    updateParticipantDonation,
    updateParticipantBloodStatus,
    getRequestDonationRecords,
} = require("../controllers/requestParticipantController");

router.post(
    "/:requestId/join",
    firebaseAuth,
    joinRequest
);

router.patch(
    "/:requestId/cancel-participation",
    firebaseAuth,
    cancelParticipation
);

router.get(
    "/:requestId/participants",
    firebaseAuth,
    adminAuth,
    getParticipants
);

router.post(
    "/:requestId/participants",
    firebaseAuth,
    adminAuth,
    addParticipant
);

router.patch(
    "/:requestId/participants/:donorUid/attendance",
    firebaseAuth,
    adminAuth,
    updateAttendanceStatus
);

router.patch(
    "/:requestId/participants/:donorUid/donation",
    firebaseAuth,
    adminAuth,
    updateParticipantDonation
);

router.patch(
    "/:requestId/participants/:donorUid/blood-status",
    firebaseAuth,
    adminAuth,
    updateParticipantBloodStatus
);

router.get(
    "/:requestId/donation-records",
    firebaseAuth,
    adminAuth,
    getRequestDonationRecords
);

module.exports = router;