const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");
const upload = require("../middleware/upload");

const {
    uploadUserProfileImage,
    uploadDonationDriveBanner,
} = require("../controllers/imageController");

router.put(
    "/users/profile/image",
    firebaseAuth,
    upload.single("image"),
    uploadUserProfileImage
);

router.put(
    "/donation-drives/:driveId/banner",
    firebaseAuth,
    adminAuth,
    upload.single("image"),
    uploadDonationDriveBanner
);

module.exports = router;