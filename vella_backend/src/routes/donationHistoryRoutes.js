const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    getDonorDonationHistory,
    getMyDonationHistory,
    getAllDonationRecordsController,
} = require("../controllers/donationHistoryController");

router.get(
    "/donation-records",
    firebaseAuth,
    adminAuth,
    getAllDonationRecordsController
);

router.get(
    "/donors/:uid/donation-history",
    firebaseAuth,
    adminAuth,
    getDonorDonationHistory
);

router.get(
    "/users/me/donation-history",
    firebaseAuth,
    getMyDonationHistory
);

module.exports = router;