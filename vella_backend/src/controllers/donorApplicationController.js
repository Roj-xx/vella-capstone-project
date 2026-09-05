const {
    createManualDonor,
    getDonorApplications,
    getDonorApplication,
    updateDonorApplication,
    verifyDonorApplication,
    rejectDonorApplication,
} = require("../services/donorApplicationService");

const {
    validateManualDonorCreation,
    validateDonorUpdate,
    validateVerification,
    validateRejection,
} = require("../validators/donorApplicationValidator");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const createManualApplication = async (req, res) => {
    try {
        const validation = validateManualDonorCreation(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const donor = await createManualDonor(
            req.user.uid,
            req.body
        );

        return successResponse(
            res,
            201,
            "Manual donor created successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getApplications = async (req, res) => {
    try {
        const applications = await getDonorApplications(
            req.query.status
        );

        return successResponse(
            res,
            200,
            "Donor applications retrieved successfully.",
            applications
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getApplication = async (req, res) => {
    try {
        const application = await getDonorApplication(
            req.params.uid
        );

        return successResponse(
            res,
            200,
            "Donor application retrieved successfully.",
            application
        );
    } catch (error) {
        return errorResponse(res, 404, error.message);
    }
};

const updateApplication = async (req, res) => {
    try {
        const validation = validateDonorUpdate(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const donor = await updateDonorApplication(
            req.params.uid,
            req.body
        );

        return successResponse(
            res,
            200,
            "Donor application updated successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const verifyApplication = async (req, res) => {
    try {
        const validation = validateVerification(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const donor = await verifyDonorApplication(
            req.user.uid,
            req.params.uid,
            req.body
        );

        return successResponse(
            res,
            200,
            "Donor application verified successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const rejectApplication = async (req, res) => {
    try {
        const validation = validateRejection(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const donor = await rejectDonorApplication(
            req.user.uid,
            req.params.uid,
            req.body.adminRemarks
        );

        return successResponse(
            res,
            200,
            "Donor application rejected successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    createManualApplication,
    getApplications,
    getApplication,
    updateApplication,
    verifyApplication,
    rejectApplication,
};