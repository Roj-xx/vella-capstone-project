const {
    createSystemUser,
    listSystemUsers,
    updateSystemUser,
} = require("../services/systemAdminService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const createUser = async (req, res) => {
    try {
        const user = await createSystemUser(req.body);

        return successResponse(
            res,
            201,
            "System user account created successfully.",
            user
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const listUsers = async (req, res) => {
    try {
        const users = await listSystemUsers();

        return successResponse(
            res,
            200,
            "System user accounts retrieved successfully.",
            users
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

const updateUser = async (req, res) => {
    try {
        const user = await updateSystemUser(
            req.params.uid,
            req.body
        );

        return successResponse(
            res,
            200,
            "System user account updated successfully.",
            user
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    createUser,
    listUsers,
    updateUser,
};