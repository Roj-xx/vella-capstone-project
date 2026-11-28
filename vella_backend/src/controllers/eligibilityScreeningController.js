const { getScreening, saveScreening, resetScreening } = require("../services/eligibilityScreeningService");
const { successResponse, errorResponse } = require("../helpers/response");

// Known errors carry a status; anything else is logged and hidden.
const fail = (res, error) => {
    if (error.status) return errorResponse(res, error.status, error.message);
    console.error(error);
    return errorResponse(res, 500, "Something went wrong.");
};

const get = async (req, res) => {
    try {
        const { kind, eventId } = req.params;
        return successResponse(res, 200, "Screening retrieved successfully.", await getScreening(req.user.uid, kind, eventId));
    } catch (error) {
        return fail(res, error);
    }
};

const put = async (req, res) => {
    try {
        const { kind, eventId } = req.params;
        return successResponse(res, 200, "Screening saved successfully.", await saveScreening(req.user.uid, kind, eventId, req.body || {}));
    } catch (error) {
        return fail(res, error);
    }
};

const remove = async (req, res) => {
    try {
        const { kind, eventId } = req.params;
        await resetScreening(req.user.uid, kind, eventId);
        return successResponse(res, 200, "Screening reset successfully.", { ok: true });
    } catch (error) {
        return fail(res, error);
    }
};

module.exports = { get, put, remove };
