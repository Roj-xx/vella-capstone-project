const { getSystemSettings, updateSystemSettings } = require("../services/systemSettingsService");
const { successResponse, errorResponse } = require("../helpers/response");

// Known errors carry a status; anything else is logged and hidden.
const fail = (res, error) => {
    if (error.status) return errorResponse(res, error.status, error.message);
    console.error(error);
    return errorResponse(res, 500, "Something went wrong.");
};

const getSettings = async (req, res) => {
    try {
        return successResponse(res, 200, "System settings retrieved successfully.", await getSystemSettings());
    } catch (error) {
        return fail(res, error);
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
        return fail(res, error);
    }
};

module.exports = { getSettings, putSettings };
