const {
    getDonationHistory,
} = require("../services/donationHistoryService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const { getAllDonationRecords } = require("../services/donationHistoryService");

const getAllDonationRecordsController = async (req, res) => {
    try {
        return successResponse(res, 200, "Donation records retrieved successfully.", await getAllDonationRecords());
    } catch (error) {
        console.error(error);
        return errorResponse(res, 500, "Something went wrong.");
    }
};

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
    getAllDonationRecordsController,
    getDonorDonationHistory,
    getMyDonationHistory,
};