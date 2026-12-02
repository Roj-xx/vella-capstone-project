const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const {
    findManualCandidate,
    buildCandidateInfo,
    sendLinkOtp,
    linkManualAccount,
    linkGoogleAccount,
    linkGoogleLogin,
    getDuplicateEmail,
    AMBIGUOUS_ERROR,
} = require("../services/accountLinkService");

const { getPasswordError } = require("../helpers/passwordPolicy");

const checkManualMatch = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
        } = req.body;

        const candidate = await findManualCandidate({
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
        });

        if (!candidate) {
            return successResponse(
                res,
                200,
                "No matching manual account found.",
                {
                    matched: false,
                    candidate: null,
                }
            );
        }

        return successResponse(
            res,
            200,
            "Matching manual account found.",
            {
                matched: true,
                candidate: buildCandidateInfo(candidate),
            }
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

const OTP_MESSAGES = [
    "Invalid or expired verification code.",
    "Verification codes are not available right now.",
    AMBIGUOUS_ERROR,
];

// Texts a verification code to the matched record's saved mobile number.
const sendOtpHandler = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
        } = req.body;

        const result = await sendLinkOtp({
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
        });

        return successResponse(res, 200, "Verification code sent.", result);
    } catch (error) {
        const statusCode = error.message.startsWith("Please wait") ? 429 : 400;
        return errorResponse(res, statusCode, error.message);
    }
};

const linkManualAccountHandler = async (req, res) => {
    try {
        const {
            email,
            password,
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
            otp,
        } = req.body;

        const passwordError = password ? getPasswordError(password) : null;

        if (passwordError) {
            return errorResponse(res, 400, passwordError);
        }

        const user = await linkManualAccount({
            email,
            password,
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
            otp,
        });

        return successResponse(
            res,
            200,
            "Account linked successfully.",
            user
        );
    } catch (error) {
        const knownMessages = [
            ...OTP_MESSAGES,
            "Email is required.",
            "Password is required.",
            "No matching manual account found.",
            "This account has already been linked. Please log in instead.",
            "The email address is already in use by another account.",
            "An account already exists for this mobile number. Please log in instead.",
        ];

        const statusCode = knownMessages.includes(error.message)
            ? 400
            : 409;

        return errorResponse(
            res,
            statusCode,
            error.message
        );
    }
};

// Kunin ang email ng umiiral nang APP (duplicate) account batay sa query
// params (mobileNumber + dateOfBirth + firstName/lastName/middleName).
const getDuplicateEmailHandler = async (req, res) => {
    try {
        const {
            mobileNumber,
            dateOfBirth,
            firstName,
            lastName,
            middleName,
            nameSuffix,
        } = req.body;

        const result = await getDuplicateEmail({
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
        });

        if (!result) {
            return successResponse(
                res,
                200,
                "No duplicate APP account email found.",
                { email: null }
            );
        }

        return successResponse(
            res,
            200,
            "Duplicate APP account email found.",
            result
        );
    } catch (error) {
        return errorResponse(
            res,
            400,
            error.message
        );
    }
};

// Ikinokonekta ang isang Google-signed-in registrant (na may tumugmang
// MANUAL record) sa umiiral nang ML-... account. Nagbibigay ng custom token
// para mai-link ng client ang Google provider sa ML-... uid.
const linkGoogleAccountHandler = async (req, res) => {
    try {
        const {
            firebaseToken,
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
            otp,
        } = req.body;

        const result = await linkGoogleAccount({
            firebaseToken,
            firstName,
            lastName,
            middleName,
            nameSuffix,
            mobileNumber,
            dateOfBirth,
            otp,
        });

        return successResponse(
            res,
            200,
            "Account linked to Google successfully.",
            result
        );
    } catch (error) {
        const knownMessages = [
            ...OTP_MESSAGES,
            "Authentication token is required.",
            "A verified Google account with an email is required.",
            "Google sign-in is required for this flow.",
            "No matching manual account found.",
            "This account has already been linked. Please log in instead.",
            "An account already exists for this mobile number. Please log in instead.",
        ];

        const statusCode = knownMessages.includes(error.message)
            ? 400
            : 409;

        return errorResponse(
            res,
            statusCode,
            error.message
        );
    }
};

// Para sa LOGIN: seamless na ini-uugnay ang isang Google login sa umiiral
// nang email+password account na may parehong email. Nagbabalik ng custom
// token para mai-link ng client ang Google provider dito.
const linkGoogleLoginHandler = async (req, res) => {
    try {
        const { googleIdToken, email } = req.body;

        const result = await linkGoogleLogin({ googleIdToken, email });

        return successResponse(
            res,
            200,
            "Google login linked successfully.",
            result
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
    checkManualMatch,
    sendOtpHandler,
    linkManualAccountHandler,
    getDuplicateEmailHandler,
    linkGoogleAccountHandler,
    linkGoogleLoginHandler,
};
