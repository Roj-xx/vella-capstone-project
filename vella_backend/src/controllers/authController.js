const { successResponse } = require("../helpers/response");
const { isEmailRegistered } = require("../services/authService");

const checkEmailExists = async (req, res) => {
    try {
        const email = req.query.email;

        if (!email || typeof email !== "string" || email.trim() === "") {
            return successResponse(res, 200, "Email check completed.", {
                exists: false,
            });
        }

        const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
        if (!emailRegex.test(email.trim())) {
            return successResponse(res, 400, "Invalid email format.", {
                exists: false,
                valid: false,
            });
        }

        const exists = await isEmailRegistered(email);

        return successResponse(res, 200, "Email check completed.", {
            exists,
            valid: true,
        });
    } catch (error) {
        return successResponse(res, 500, "Unable to check email.", {
            exists: false,
            valid: false,
        });
    }
};

module.exports = {
    checkEmailExists,
};
