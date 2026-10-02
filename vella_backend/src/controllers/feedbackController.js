const {
    getFeedback,
    saveFeedback,
    listFeedback,
} = require("../services/feedbackService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const submitFeedback = async (req, res) => {
    try {
        const { uid } = req.user;

        const rating = Number(req.body.rating);
        const comment = String(req.body.comment || "").trim();

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return errorResponse(
                res,
                400,
                "Rating must be a whole number between 1 and 5."
            );
        }

        if (comment.length > 500) {
            return errorResponse(
                res,
                400,
                "Comment must be 500 characters or fewer."
            );
        }

        const feedback = await saveFeedback(uid, { rating, comment });

        return successResponse(
            res,
            200,
            "Feedback submitted successfully.",
            feedback
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getMyFeedback = async (req, res) => {
    try {
        const { uid } = req.user;

        const feedback = await getFeedback(uid);

        return successResponse(
            res,
            200,
            "Feedback retrieved successfully.",
            feedback
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const listFeedbackByAdmin = async (req, res) => {
    try {
        const feedback = await listFeedback();

        return successResponse(
            res,
            200,
            "Feedback retrieved successfully.",
            feedback
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    submitFeedback,
    getMyFeedback,
    listFeedbackByAdmin,
};