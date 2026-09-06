const {
    joinDonationDrive,
    cancelParticipation,
    getDriveParticipants,
    addParticipantByAdmin,
    updateAttendance,
    updateDonationStatus,
    updateParticipantBloodStatus,
    getDriveDonationRecords,
} = require("../services/driveParticipantService");

// ADD-ON FEATURE: nagfa-fabricate ng placeholder donor profile kapag
// nag-join ang hindi pa verified na user (wala pang `donors/<uid>`).
// Para i-revert: ibalik sa `joinDonationDrive` ang tawag sa baba at
// tanggalin ang file na `../features/autoDonorProfileOnJoin`.
const {
    joinDriveWithAutoDonorProfile,
} = require("../features/autoDonorProfileOnJoin");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const {
    validateAttendanceUpdate,
    validateDonationUpdate,
    validateBloodStatusUpdate,
} = require("../validators/driveParticipantValidator");

const { DONATION_STATUS } = require("../constants/enums");
const { BLOOD_STATUS } = require("../constants/enums");

const joinDrive = async (req, res) => {
    try {
        const participant = await joinDriveWithAutoDonorProfile(
            req.params.driveId,
            req.user.uid
        );

        return successResponse(
            res,
            201,
            "Successfully joined the donation drive.",
            participant
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const cancelDriveParticipation = async (req, res) => {
    try {
        const participant = await cancelParticipation(
            req.params.driveId,
            req.user.uid
        );

        return successResponse(
            res,
            200,
            "Participation cancelled successfully.",
            participant
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getParticipants = async (req, res) => {
    try {
        const participants =
            await getDriveParticipants(
                req.params.driveId
            );

        return successResponse(
            res,
            200,
            "Participants retrieved successfully.",
            participants
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const addParticipant = async (req, res) => {
    try {
        if (!req.body.donorUid) {
            return errorResponse(
                res,
                400,
                "Donor UID is required."
            );
        }

        const participant =
            await addParticipantByAdmin(
                req.params.driveId,
                req.body.donorUid
            );

        return successResponse(
            res,
            201,
            "Participant added successfully.",
            participant
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const updateAttendanceStatus = async (req, res) => {
    try {
        const validation = validateAttendanceUpdate(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const participant = await updateAttendance(
            req.params.driveId,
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
        return errorResponse(res, 400, error.message);
    }
};

const updateParticipantDonation = async (req, res) => {
    try {
        const validation = validateDonationUpdate(req.body);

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
                req.params.driveId,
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
        console.error(
            "Donation update error:",
            error
        );

        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const getDonationRecords = async (req, res) => {
    try {
        const records =
            await getDriveDonationRecords(
                req.params.driveId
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

const updateParticipantBlood = async (req, res) => {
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

        const participant =
            await updateParticipantBloodStatus(
                req.user.uid,
                req.params.driveId,
                req.params.donorUid,
                req.body.bloodStatus,
                req.body.remarks
            );

        return successResponse(
            res,
            200,
            "Blood status updated successfully.",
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

module.exports = {
    joinDrive,
    cancelDriveParticipation,
    getParticipants,
    addParticipant,
    updateAttendanceStatus,
    updateParticipantDonation,
    updateParticipantBlood,
    getDonationRecords,
};