const {
    BLOOD_TYPES,
    DONOR_TYPES,
} = require("../constants/enums");

const validateDonorProfile = (data) => {
    const { bloodType, donorType } = data;

    if (!bloodType || !donorType) {
        return {
            isValid: false,
            message: "Blood type and donor type are required.",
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

    return {
        isValid: true,
    };
};

const validateVerification = (data) => {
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

    return {
        isValid: true,
    };
};

module.exports = {
    validateDonorProfile,
    validateDonorUpdate,
    validateVerification,
};