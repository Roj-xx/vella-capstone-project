const {
    createDonationDrive,
    getDonationDrives,
    getDonationDrive,
    updateDonationDrive,
    startDonationDrive,
    completeDonationDrive,
    postponeDonationDrive,
    cancelDonationDrive,
    scheduleDonationDrive,
} = require("../services/donationDriveService");

const {
    validateCreateDonationDrive,
    validateUpdateDonationDrive,
} = require("../validators/donationDriveValidator");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");
const { notifyDrive } = require("../services/activityNotifications");

const createDrive = async (req, res) => {
    try {
        const validation = validateCreateDonationDrive(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const drive = await createDonationDrive(
            req.user.uid,
            req.body
        );
        notifyDrive("created", drive);

        return successResponse(
            res,
            201,
            "Donation drive created successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getDrives = async (req, res) => {
    try {
        const drives = await getDonationDrives(
            req.query.status
        );

        return successResponse(
            res,
            200,
            "Donation drives retrieved successfully.",
            drives
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getDrive = async (req, res) => {
    try {
        const drive = await getDonationDrive(
            req.params.driveId
        );

        return successResponse(
            res,
            200,
            "Donation drive retrieved successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 404, error.message);
    }
};

const updateDrive = async (req, res) => {
    try {
        const validation = validateUpdateDonationDrive(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const drive = await updateDonationDrive(
            req.params.driveId,
            req.body
        );
        notifyDrive("updated", drive);

        return successResponse(
            res,
            200,
            "Donation drive updated successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const startDrive = async (req, res) => {
    try {
        const drive = await startDonationDrive(
            req.params.driveId
        );

        return successResponse(
            res,
            200,
            "Donation drive started successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const completeDrive = async (req, res) => {
    try {
        const drive = await completeDonationDrive(
            req.params.driveId
        );

        return successResponse(
            res,
            200,
            "Donation drive completed successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const postponeDrive = async (req, res) => {
    try {
        const drive = await postponeDonationDrive(
            req.params.driveId,
            req.body
        );
        notifyDrive("rescheduled", drive);

        return successResponse(
            res,
            200,
            "Donation drive rescheduled successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const cancelDrive = async (req, res) => {
    try {
        const drive = await cancelDonationDrive(
            req.params.driveId
        );
        notifyDrive("cancelled", drive);

        return successResponse(
            res,
            200,
            "Donation drive cancelled successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const scheduleDrive = async (req, res) => {
    try {
        const drive = await scheduleDonationDrive(
            req.params.driveId
        );

        return successResponse(
            res,
            200,
            "Donation drive scheduled successfully.",
            drive
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    createDrive,
    getDrives,
    getDrive,
    updateDrive,
    startDrive,
    completeDrive,
    postponeDrive,
    cancelDrive,
    scheduleDrive,
};