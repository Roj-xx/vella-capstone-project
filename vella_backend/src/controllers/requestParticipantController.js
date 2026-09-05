const {
    joinBloodRequest,
    cancelRequestParticipation,
    getRequestParticipants,
    addParticipantByAdmin,
    updateAttendance,
    updateDonationStatus,
    updateBloodStatus,
    getDonationRecordsByRequest,
} = require("../services/requestParticipantService");

const {
    validateAttendanceUpdate,
    validateDonationUpdate,
    validateBloodStatusUpdate
} = require("../validators/requestParticipantValidator");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const joinRequest = async (req, res) => {
    try {
        const participant = await joinBloodRequest(
            req.params.requestId,
            req.user.uid
        );

        return successResponse(
            res,
            201,
            "Successfully joined the blood request.",
            participant
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const cancelParticipation = async (req, res) => {
    try {
        const participant =
            await cancelRequestParticipation(
                req.params.requestId,
                req.user.uid
            );

        return successResponse(
            res,
            200,
            "Participation cancelled successfully.",
            participant
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const getParticipants = async (req, res) => {
    try {
        const participants =
            await getRequestParticipants(
                req.params.requestId
            );

        return successResponse(
            res,
            200,
            "Participants retrieved successfully.",
            participants
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const addParticipant = async (req, res) => {
    try {
        const participant =
            await addParticipantByAdmin(
                req.params.requestId,
                req.body.donorUid
            );

        return successResponse(
            res,
            201,
            "Participant added successfully.",
            participant
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const updateAttendanceStatus = async (
    req,
    res
) => {
    try {
        const validation =
            validateAttendanceUpdate(
                req.body
            );

        if (!validation.isValid) {
            return errorResponse(
                res,
                400,
                validation.message
            );
        }

        const participant =
            await updateAttendance(
                req.params.requestId,
                req.params.donorUid,
                req.body.attendanceStatus
            );

        return successResponse(
            res,
            200,
            "Attendance updated successfully.",
            participant
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const updateParticipantDonation = async (
    req,
    res
) => {
    try {
        const validation =
            validateDonationUpdate(
                req.body
            );

        if (!validation.isValid) {
            return errorResponse(
                res,
                400,
                validation.message
            );
        }

        const participant =
            await updateDonationStatus(
                req.user.uid,
                req.params.requestId,
                req.params.donorUid,
                req.body.donationStatus
            );

        return successResponse(
            res,
            200,
            "Donation status updated successfully.",
            participant
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const updateParticipantBloodStatus = async (
    req,
    res
) => {
    try {
        const validation =
            validateBloodStatusUpdate(req.body);

        if (!validation.isValid) {
            return errorResponse(
                res,
                400,
                validation.message
            );
        }

        const donation =
            await updateBloodStatus(
                req.user.uid,
                req.params.requestId,
                req.params.donorUid,
                req.body.bloodStatus
            );

        return successResponse(
            res,
            200,
            "Blood status updated successfully.",
            donation
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const getRequestDonationRecords = async (req, res) => {
    try {
        const records = await getDonationRecordsByRequest(
            req.params.requestId
        );

        return successResponse(
            res,
            200,
            "Donation records retrieved successfully.",
            records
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
    joinRequest,
    cancelParticipation,
    getParticipants,
    addParticipant,
    updateAttendanceStatus,
    updateParticipantDonation,
    updateParticipantBloodStatus,
    getRequestDonationRecords,
};