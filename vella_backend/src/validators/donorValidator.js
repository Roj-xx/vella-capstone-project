const {
    BLOOD_TYPES,
    DONOR_TYPES,
} = require("../constants/enums");

const validateDonorProfile = (data) => {
    const { bloodType, donorType } = data;

    // Blood type and donor type are OPTIONAL. A donor may create an account
    // without completing the donor profile (registration can be skipped and
    // the account is left as "incomplete"). Only the *format* is validated
    // here when a value is actually provided.
    if (
        bloodType &&
        !Object.values(BLOOD_TYPES).includes(bloodType)
    ) {
        return {
            isValid: false,
            message: "Invalid blood type.",
        };
    }

    if (
        donorType &&
        !Object.values(DONOR_TYPES).includes(donorType)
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