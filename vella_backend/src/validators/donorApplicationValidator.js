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

const validateManualDonorCreation = (data) => {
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