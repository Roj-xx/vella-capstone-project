const {
    getDonationHistory,
} = require("../services/donationHistoryService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const getDonorDonationHistory = async (
    req,
    res
) => {
    try {
        const { uid } = req.params;

        const sort =
            req.query.sort || "newest";

        const history =
            await getDonationHistory(
                uid,
                sort
            );

        return successResponse(
            res,
            200,
            "Donation history retrieved successfully.",
            history
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const getMyDonationHistory = async (
    req,
    res
) => {
    try {
        const sort =
            req.query.sort || "newest";

        const history =
            await getDonationHistory(
                req.user.uid,
                sort
            );

        return successResponse(
            res,
            200,
            "Donation history retrieved successfully.",
            history
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

module.exports = {
    getDonorDonationHistory,
    getMyDonationHistory,
};