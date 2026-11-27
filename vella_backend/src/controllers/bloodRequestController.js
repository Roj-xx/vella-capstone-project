const {
    createBloodRequest,
    getBloodRequests,
    getBloodRequest,
    updateBloodRequest,
    scheduleBloodRequest,
    startBloodRequest,
    completeBloodRequest,
    postponeBloodRequest,
    cancelBloodRequest,
} = require("../services/bloodRequestService");

const {
    validateCreateBloodRequest,
    validateUpdateBloodRequest,
} = require("../validators/bloodRequestValidator");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");
const { notifyRequest } = require("../services/activityNotifications");

const createRequest = async (req, res) => {
    try {
        const validation =
            validateCreateBloodRequest(req.body);

        if (!validation.isValid) {
            return errorResponse(
                res,
                400,
                validation.message
            );
        }

        const request =
            await createBloodRequest(
                req.user.uid,
                req.body
            );
        notifyRequest("created", request);

        return successResponse(
            res,
            201,
            "Blood request created successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const getRequests = async (req, res) => {
    try {
        const requests =
            await getBloodRequests(
                req.query.status
            );

        return successResponse(
            res,
            200,
            "Blood requests retrieved successfully.",
            requests
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const getRequest = async (req, res) => {
    try {
        const request =
            await getBloodRequest(
                req.params.requestId
            );

        return successResponse(
            res,
            200,
            "Blood request retrieved successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            404,
            error.message
        );
    }
};

const updateRequest = async (req, res) => {
    try {
        const validation =
            validateUpdateBloodRequest(
                req.body
            );

        if (!validation.isValid) {
            return errorResponse(
                res,
                400,
                validation.message
            );
        }

        const request =
            await updateBloodRequest(
                req.params.requestId,
                req.body
            );
        notifyRequest("updated", request);

        return successResponse(
            res,
            200,
            "Blood request updated successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const scheduleRequest = async (req, res) => {
    try {
        const request =
            await scheduleBloodRequest(
                req.params.requestId
            );

        return successResponse(
            res,
            200,
            "Blood request scheduled successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const startRequest = async (req, res) => {
    try {
        const request =
            await startBloodRequest(
                req.params.requestId
            );

        return successResponse(
            res,
            200,
            "Blood request started successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const completeRequest = async (req, res) => {
    try {
        const request =
            await completeBloodRequest(
                req.params.requestId
            );

        return successResponse(
            res,
            200,
            "Blood request completed successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const postponeRequest = async (req, res) => {
    try {
        const request =
            await postponeBloodRequest(
                req.params.requestId,
                req.body
            );
        notifyRequest("rescheduled", request);

        return successResponse(
            res,
            200,
            "Blood request rescheduled successfully.",
            request
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const cancelRequest = async (req, res) => {
    try {
        const request =
            await cancelBloodRequest(
                req.params.requestId
            );
        notifyRequest("cancelled", request);

        return successResponse(
            res,
            200,
            "Blood request cancelled successfully.",
            request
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
    createRequest,
    getRequests,
    getRequest,
    updateRequest,
    scheduleRequest,
    startRequest,
    completeRequest,
    postponeRequest,
    cancelRequest,
};