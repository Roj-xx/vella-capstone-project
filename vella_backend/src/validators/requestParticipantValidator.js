const {
    ATTENDANCE_STATUS,
    DONATION_STATUS,
} = require("../constants/enums");

const validateAttendanceUpdate = (data) => {
    if (
        !Object.values(ATTENDANCE_STATUS).includes(
            data.attendanceStatus
        )
    ) {
        return {
            isValid: false,
            message: "Invalid attendance status.",
        };
    }

    return {
        isValid: true,
    };
};

const validateDonationUpdate = (data) => {
    if (
        !Object.values(DONATION_STATUS).includes(
            data.donationStatus
        )
    ) {
        return {
            isValid: false,
            message: "Invalid donation status.",
        };
    }

    return {
        isValid: true,
    };
};

const validateBloodStatusUpdate = (data) => {
    const { BLOOD_STATUS } = require("../constants/enums");

    if (
        !Object.values(BLOOD_STATUS).includes(
            data.bloodStatus
        )
    ) {
        return {
            isValid: false,
            message: "Invalid blood status.",
        };
    }

    return {
        isValid: true,
    };
};

module.exports = {
    validateAttendanceUpdate,
    validateDonationUpdate,
    validateBloodStatusUpdate,
};