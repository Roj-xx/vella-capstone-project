const {
    getMyRewards,
    setLeaderboardOptIn,
    getLeaderboard,
    listDonorRewards,
    getDonorRewards,
    getVerifiedDonations,
    verifyGallooners,
    recordQuizAttempt,
} = require("../services/rewardsService");

const recognition = require("../services/recognitionService");
const learnContent = require("../services/learnContentService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

// Known errors carry a status; anything else is logged and hidden.
const handle = (message, run) => async (req, res) => {
    try {
        return successResponse(res, 200, message, await run(req));
    } catch (error) {
        if (error.status) return errorResponse(res, error.status, error.message);
        console.error(error);
        return errorResponse(res, 500, "Something went wrong.");
    }
};

module.exports = {
    getMyRewardsController: handle("Rewards retrieved successfully.", (req) =>
        getMyRewards(req.user.uid)
    ),
    setLeaderboardOptInController: handle("Leaderboard preference saved.", (req) =>
        setLeaderboardOptIn(req.user.uid, req.body?.optIn)
    ),
    getLeaderboardController: handle("Leaderboard retrieved successfully.", (req) =>
        getLeaderboard(
            req.user.uid,
            String(req.query.category || "overallXp"),
            String(req.query.period || "allTime")
        )
    ),
    listDonorRewardsController: handle("Donor rewards retrieved successfully.", () =>
        listDonorRewards()
    ),
    getDonorRewardsController: handle("Donor rewards retrieved successfully.", (req) =>
        getDonorRewards(req.params.uid)
    ),
    getVerifiedDonationsController: handle("Verified donations retrieved successfully.", (req) =>
        getVerifiedDonations(req.params.uid)
    ),
    verifyGalloonersController: handle("Gallooner verification recorded.", (req) =>
        verifyGallooners(req.user.uid, req.body?.uids)
    ),
    recordQuizAttemptController: handle("Quiz attempt recorded.", (req) =>
        recordQuizAttempt(
            req.user.uid,
            req.params.quizId,
            req.body?.correct,
            req.body?.total
        )
    ),
    getMyInvitationController: handle("Invitation retrieved successfully.", (req) =>
        recognition.getMyInvitation(req.user.uid)
    ),
    respondToInvitationController: handle("RSVP saved.", (req) =>
        recognition.respondToInvitation(req.user.uid, req.body?.eventId, req.body?.response)
    ),
    getRecognitionController: handle("Recognition event retrieved successfully.", () =>
        recognition.getRecognition()
    ),
    createEventController: handle("Recognition event created.", (req) =>
        recognition.createEvent(req.user.uid, req.body)
    ),
    updateEventController: handle("Recognition event updated.", (req) =>
        recognition.updateEvent(req.user.uid, req.params.eventId, req.body?.changes, req.body?.notice)
    ),
    sendInvitationsController: handle("Invitations sent.", (req) =>
        recognition.sendInvitations(req.user.uid, req.params.eventId, req.body?.uids, req.body?.message)
    ),
    sendRemindersController: handle("Reminders sent.", (req) =>
        recognition.sendReminders(req.user.uid, req.params.eventId, req.body?.uids, req.body?.message)
    ),
    listPublishedContentController: handle("Learn content retrieved successfully.", () =>
        learnContent.listPublished()
    ),
    listAllContentController: handle("Learn content retrieved successfully.", () =>
        learnContent.listAll()
    ),
    saveContentController: handle("Learn content saved.", (req) =>
        learnContent.saveChanges(req.user.uid, req.body)
    ),
};
