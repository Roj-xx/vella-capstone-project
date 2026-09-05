const {
    uploadProfileImage,
    uploadDriveBanner,
} = require("../services/imageService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const uploadUserProfileImage = async (
    req,
    res
) => {
    try {
        if (!req.file) {
            return errorResponse(
                res,
                400,
                "No image uploaded."
            );
        }

        const user =
            await uploadProfileImage(
                req.user.uid,
                req.file
            );

        return successResponse(
            res,
            200,
            "Profile image uploaded successfully.",
            user
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const uploadDonationDriveBanner = async (
    req,
    res
) => {
    try {
        if (!req.file) {
            return errorResponse(
                res,
                400,
                "No image uploaded."
            );
        }

        const drive =
            await uploadDriveBanner(
                req.params.driveId,
                req.file
            );

        return successResponse(
            res,
            200,
            "Drive banner uploaded successfully.",
            drive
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
    uploadUserProfileImage,
    uploadDonationDriveBanner,
};