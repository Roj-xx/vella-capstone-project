const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    joinDrive,
    cancelDriveParticipation,
    getParticipants,
    addParticipant,
    updateAttendanceStatus,
    updateParticipantDonation,
    updateParticipantBlood,
    getDonationRecords,
} = require("../controllers/driveParticipantController");

// Donor
router.post(
    "/:driveId/join",
    firebaseAuth,
    joinDrive
);

router.patch(
    "/:driveId/cancel-participation",
    firebaseAuth,
    cancelDriveParticipation
);

// Admin
router.get(
    "/:driveId/participants",
    firebaseAuth,
    adminAuth,
    getParticipants
);

router.post(
    "/:driveId/participants",
    firebaseAuth,
    adminAuth,
    addParticipant
);

router.patch(
    "/:driveId/participants/:donorUid/attendance",
    firebaseAuth,
    adminAuth,
    updateAttendanceStatus
);

router.patch(
    "/:driveId/participants/:donorUid/donation",
    firebaseAuth,
    adminAuth,
    updateParticipantDonation
);

router.get(
    "/:driveId/donation-records",
    firebaseAuth,
    adminAuth,
    getDonationRecords
);

router.patch(
    "/:driveId/participants/:donorUid/blood-status",
    firebaseAuth,
    adminAuth,
    updateParticipantBlood
);

module.exports = router;