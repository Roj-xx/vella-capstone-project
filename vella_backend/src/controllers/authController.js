const { successResponse, errorResponse } = require("../helpers/response");
const { isEmailRegistered } = require("../services/authService");
const { findReferrerUid } = require("../services/rewardsService");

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

// Only says whether a code exists; never reveals who owns it.
const checkReferralCode = async (req, res) => {
    try {
        const valid = Boolean(await findReferrerUid(req.query.code));
        return successResponse(res, 200, "Referral code checked.", { valid });
    } catch (error) {
        console.error(error);
        return errorResponse(res, 500, "Unable to check referral code.");
    }
};

module.exports = {
    checkEmailExists,
    checkReferralCode,
};
