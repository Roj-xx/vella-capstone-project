const { getSystemSettings, updateSystemSettings } = require("../services/systemSettingsService");
const { successResponse, errorResponse } = require("../helpers/response");

const getSettings = async (req, res) => {
    try {
        return successResponse(res, 200, "System settings retrieved successfully.", await getSystemSettings());
    } catch (error) {
        return errorResponse(res, error.status || 500, error.message);
    }
};

const putSettings = async (req, res) => {
    try {
        const { demoMode, demoRecipientEmail } = req.body || {};
        return successResponse(
            res,
            200,
            "System settings updated successfully.",
            await updateSystemSettings({ demoMode, demoRecipientEmail })
        );
    } catch (error) {
        return errorResponse(res, error.status || 500, error.message);
    }
};

module.exports = { getSettings, putSettings };
