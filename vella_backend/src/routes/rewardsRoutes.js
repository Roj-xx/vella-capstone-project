const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    getMyRewardsController,
    setLeaderboardOptInController,
    getLeaderboardController,
    listDonorRewardsController,
    getDonorRewardsController,
    getVerifiedDonationsController,
    verifyGalloonersController,
    recordQuizAttemptController,
} = require("../controllers/rewardsController");

// Donor (mobile)
router.get("/rewards/me", firebaseAuth, getMyRewardsController);
router.put("/rewards/me/leaderboard-opt-in", firebaseAuth, setLeaderboardOptInController);
router.post("/learn/quizzes/:quizId/attempts", firebaseAuth, recordQuizAttemptController);

// Donor + staff: opted-in display names only, no personal data.
router.get("/rewards/leaderboard", firebaseAuth, getLeaderboardController);

// Staff (web portal)
router.get("/rewards/donors", firebaseAuth, adminAuth, listDonorRewardsController);
router.get("/rewards/donors/:uid", firebaseAuth, adminAuth, getDonorRewardsController);
router.get("/rewards/donors/:uid/donations", firebaseAuth, adminAuth, getVerifiedDonationsController);
router.post("/rewards/gallooners/verify", firebaseAuth, adminAuth, verifyGalloonersController);

module.exports = router;
