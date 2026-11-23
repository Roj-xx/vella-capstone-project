const {
    BLOOD_TYPES,
    DONOR_TYPES,
} = require("../constants/enums");

const ALLOWED_GENDERS = [
    "male",
    "female",
    "prefer_not_to_say",
];

const MOBILE_REGEX = /^09\d{9}$/;

const { getTextFieldError } = require("../helpers/fieldChecks");

const validateManualDonorCreation = (data) => {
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
        bloodType,
        donorType,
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
        !barangay ||
        !bloodType ||
        !donorType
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

    if (!Object.values(BLOOD_TYPES).includes(bloodType)) {
        return {
            isValid: false,
            message: "Invalid blood type.",
        };
    }

    if (!Object.values(DONOR_TYPES).includes(donorType)) {
        return {
            isValid: false,
            message: "Invalid donor type.",
        };
    }

    if (
        data.adminRemarks !== undefined &&
        typeof data.adminRemarks !== "string"
    ) {
        return {
            isValid: false,
            message: "Admin remarks must be a string.",
        };
    }

    return {
        isValid: true,
    };
};

const validateDonorUpdate = (data) => {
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

    if (data.gender && !ALLOWED_GENDERS.includes(data.gender)) {
        return {
            isValid: false,
            message: "Invalid gender.",
        };
    }

    if (data.mobileNumber && !MOBILE_REGEX.test(data.mobileNumber)) {
        return {
            isValid: false,
            message: "Invalid mobile number.",
        };
    }

    if (
        data.bloodType &&
        !Object.values(BLOOD_TYPES).includes(data.bloodType)
    ) {
        return {
            isValid: false,
            message: "Invalid blood type.",
        };
    }

    if (
        data.donorType &&
        !Object.values(DONOR_TYPES).includes(data.donorType)
    ) {
        return {
            isValid: false,
            message: "Invalid donor type.",
        };
    }

    if (
        data.adminRemarks !== undefined &&
        typeof data.adminRemarks !== "string"
    ) {
        return {
            isValid: false,
            message: "Admin remarks must be a string.",
        };
    }

    return {
        isValid: true,
    };
};

const validateVerification = (data) => {
    const textError = getTextFieldError(data);

    if (textError) {
        return {
            isValid: false,
            message: textError,
        };
    }

    if (
        data.adminRemarks !== undefined &&
        typeof data.adminRemarks !== "string"
    ) {
        return {
            isValid: false,
            message: "Admin remarks must be a string.",
        };
    }

    return {
        isValid: true,
    };
};

const validateRejection = (data) => {
    const textError = getTextFieldError(data);

    if (textError) {
        return {
            isValid: false,
            message: textError,
        };
    }

    if (
        !data.adminRemarks ||
        typeof data.adminRemarks !== "string"
    ) {
        return {
            isValid: false,
            message: "Admin remarks are required.",
        };
    }

    return {
        isValid: true,
    };
};

module.exports = {
    validateManualDonorCreation,
    validateDonorUpdate,
    validateVerification,
    validateRejection,
};