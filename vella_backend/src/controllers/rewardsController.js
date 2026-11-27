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
};
