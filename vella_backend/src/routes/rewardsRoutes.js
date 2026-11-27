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
    getRecognitionController,
    getMyInvitationController,
    respondToInvitationController,
    createEventController,
    updateEventController,
    sendInvitationsController,
    sendRemindersController,
    listPublishedContentController,
    listAllContentController,
    saveContentController,
} = require("../controllers/rewardsController");

// Donor (mobile)
router.get("/rewards/me", firebaseAuth, getMyRewardsController);
router.put("/rewards/me/leaderboard-opt-in", firebaseAuth, setLeaderboardOptInController);
router.post("/learn/quizzes/:quizId/attempts", firebaseAuth, recordQuizAttemptController);
router.get("/rewards/me/invitation", firebaseAuth, getMyInvitationController);
router.put("/rewards/me/invitation", firebaseAuth, respondToInvitationController);

// Donor + staff: opted-in display names only, no personal data.
router.get("/rewards/leaderboard", firebaseAuth, getLeaderboardController);

// Staff (web portal)
router.get("/rewards/donors", firebaseAuth, adminAuth, listDonorRewardsController);
router.get("/rewards/donors/:uid", firebaseAuth, adminAuth, getDonorRewardsController);
router.get("/rewards/donors/:uid/donations", firebaseAuth, adminAuth, getVerifiedDonationsController);
router.post("/rewards/gallooners/verify", firebaseAuth, adminAuth, verifyGalloonersController);

router.get("/rewards/recognition", firebaseAuth, adminAuth, getRecognitionController);
router.post("/rewards/recognition/events", firebaseAuth, adminAuth, createEventController);
router.put("/rewards/recognition/events/:eventId", firebaseAuth, adminAuth, updateEventController);
router.post("/rewards/recognition/events/:eventId/invitations", firebaseAuth, adminAuth, sendInvitationsController);
router.post("/rewards/recognition/events/:eventId/reminders", firebaseAuth, adminAuth, sendRemindersController);

// Learn content: donors read published items; staff manage everything.
router.get("/learn/content", firebaseAuth, listPublishedContentController);
router.get("/learn/content/all", firebaseAuth, adminAuth, listAllContentController);
router.put("/learn/content", firebaseAuth, adminAuth, saveContentController);

module.exports = router;
