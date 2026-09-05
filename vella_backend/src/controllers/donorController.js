const {
    submitDonorProfile,
    getDonorProfile,
    updateDonorProfile,
} = require("../services/donorService");

const {
    validateDonorProfile,
    validateDonorUpdate,
} = require("../validators/donorValidator");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const submitProfile = async (req, res) => {
    try {
        const { uid } = req.user;

        const validation = validateDonorProfile(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const donor = await submitDonorProfile(uid, req.body);

        return successResponse(
            res,
            201,
            "Donor profile submitted successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const getProfile = async (req, res) => {
    try {
        const donor = await getDonorProfile(req.user.uid);

        return successResponse(
            res,
            200,
            "Donor profile retrieved successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 404, error.message);
    }
};

const updateProfile = async (req, res) => {
    try {
        const validation = validateDonorUpdate(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const donor = await updateDonorProfile(
            req.user.uid,
            req.body
        );

        return successResponse(
            res,
            200,
            "Donor profile updated successfully.",
            donor
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    submitProfile,
    getProfile,
    updateProfile,
};