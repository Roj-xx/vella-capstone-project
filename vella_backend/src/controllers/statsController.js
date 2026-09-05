const {
    getMyActivityStats,
} = require("../services/statsService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const getMyActivityStatsController = async (
    req,
    res
) => {
    try {
        const stats =
            await getMyActivityStats(
                req.user.uid
            );

        return successResponse(
            res,
            200,
            "Activity stats retrieved successfully.",
            stats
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
    getMyActivityStatsController,
};
