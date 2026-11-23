const { getTextFieldError } = require("../helpers/fieldChecks");

const ALLOWED_GENDERS = [
    "male",
    "female",
    "prefer_not_to_say",
];

const MOBILE_REGEX = /^09\d{9}$/;

const validateCreateProfile = (data) => {
    const textError = getTextFieldError(data);

    if (textError) {
        return {
            isValid: false,
            message: textError,
        };
    }

    const {
        firstName,
        lastName,
        dateOfBirth,
        gender,
        mobileNumber,
        region,
        province,
        municipality,
        barangay,
    } = data;

    if (
        !firstName ||
        !lastName ||
        !dateOfBirth ||
        !gender ||
        !mobileNumber ||
        !region ||
        !province ||
        !municipality ||
        !barangay
    ) {
        return {
            isValid: false,
            message: "All required fields must be provided.",
        };
    }

    if (!ALLOWED_GENDERS.includes(gender)) {
        return {
            isValid: false,
            message: "Invalid gender.",
        };
    }

    if (!MOBILE_REGEX.test(mobileNumber)) {
        return {
            isValid: false,
            message: "Invalid mobile number.",
        };
    }

    return {
        isValid: true,
    };
};

const validateUpdateProfile = (data) => {
    const textError = getTextFieldError(data);

    if (textError) {
        return {
            isValid: false,
            message: textError,
        };
    }

    if (Object.keys(data).length === 0) {
        return {
            isValid: false,
            message: "No fields to update.",
        };
    }

    if (
        (data.firstName !== undefined || data.lastName !== undefined) &&
        (!data.firstName || !data.lastName)
    ) {
        return {
            isValid: false,
            message: "Both first name and last name are required.",
        };
    }

    if (
        data.gender &&
        !ALLOWED_GENDERS.includes(data.gender)
    ) {
        return {
            isValid: false,
            message: "Invalid gender.",
        };
    }

    if (
        data.mobileNumber &&
        !MOBILE_REGEX.test(data.mobileNumber)
    ) {
        return {
            isValid: false,
            message: "Invalid mobile number.",
        };
    }

    return {
        isValid: true,
    };
};

module.exports = {
    validateCreateProfile,
    validateUpdateProfile,
};