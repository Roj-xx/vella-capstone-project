const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    createDrive,
    getDrives,
    getDrive,
    updateDrive,
    startDrive,
    completeDrive,
    postponeDrive,
    cancelDrive,
    scheduleDrive,
} = require("../controllers/donationDriveController");

router.post(
    "/",
    firebaseAuth,
    adminAuth,
    createDrive
);

router.get(
    "/",
    firebaseAuth,
    getDrives
);

router.get(
    "/:driveId",
    firebaseAuth,
    getDrive
);

router.put(
    "/:driveId",
    firebaseAuth,
    adminAuth,
    updateDrive
);

router.patch(
    "/:driveId/start",
    firebaseAuth,
    adminAuth,
    startDrive
);

router.patch(
    "/:driveId/complete",
    firebaseAuth,
    adminAuth,
    completeDrive
);

router.patch(
    "/:driveId/postpone",
    firebaseAuth,
    adminAuth,
    postponeDrive
);

router.patch(
    "/:driveId/cancel",
    firebaseAuth,
    adminAuth,
    cancelDrive
);

router.patch(
    "/:driveId/schedule",
    firebaseAuth,
    adminAuth,
    scheduleDrive
);

module.exports = router;