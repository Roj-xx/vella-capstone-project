const {
    createUserProfile,
    getUserProfile,
    updateUserProfile,
    updateUserByAdmin,
} = require("../services/userService");

const {
    validateCreateProfile,
    validateUpdateProfile,
} = require("../validators/userValidator");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const {
    notifyApplicationIncompleteIfStillIncomplete,
} = require("../services/notificationService");

const createProfile = async (req, res) => {
    try {
        const { uid, email } = req.user;

        const validation = validateCreateProfile(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const user = await createUserProfile(uid, email, req.body);

        return successResponse(
            res,
            201,
            "User profile created successfully.",
            user
        );
    } catch (error) {
        let statusCode = 400;

        if (error.message === "User profile already exists.") {
            statusCode = 409;
        }

        return errorResponse(res, statusCode, error.message);
    }
};

const getProfile = async (req, res) => {
    try {
        const { uid } = req.user;

        const user = await getUserProfile(uid);

        return successResponse(
            res,
            200,
            "User profile retrieved successfully.",
            user
        );
    } catch (error) {
        let statusCode = 400;

        if (error.message === "User profile not found.") {
            statusCode = 404;
        }

        return errorResponse(res, statusCode, error.message);
    }
};

const updateProfile = async (req, res) => {
    try {
        const { uid } = req.user;

        const validation = validateUpdateProfile(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const user = await updateUserProfile(uid, req.body);

        return successResponse(
            res,
            200,
            "User profile updated successfully.",
            user
        );
    } catch (error) {
        let statusCode = 400;

        if (error.message === "User profile not found.") {
            statusCode = 404;
        }

        return errorResponse(res, statusCode, error.message);
    }
};

const updateProfileByAdmin = async (req, res) => {
    try {
        const validation = validateUpdateProfile(req.body);

        if (!validation.isValid) {
            return errorResponse(res, 400, validation.message);
        }

        const user = await updateUserByAdmin(
            req.params.uid,
            req.body
        );

        return successResponse(
            res,
            200,
            "User profile updated successfully.",
            user
        );
    } catch (error) {
        let statusCode = 400;

        if (error.message === "User profile not found.") {
            statusCode = 404;
        }

        return errorResponse(res, statusCode, error.message);
    }
};

const finishApplication = async (req, res) => {
    try {
        const { uid } = req.user;

        // Ang mobile registration ay tinatawag ito kapag natapos ang
        // registration NANG WALANG donasyon info (Skip for Now). Fire-and-forget
        // ang incomplete notice, at isang beses lang (nililimitahan ng status
        // guard sa service layer).
        await notifyApplicationIncompleteIfStillIncomplete(uid);

        return successResponse(
            res,
            200,
            "Application finalized successfully."
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    createProfile,
    getProfile,
    updateProfile,
    updateProfileByAdmin,
    finishApplication,
};