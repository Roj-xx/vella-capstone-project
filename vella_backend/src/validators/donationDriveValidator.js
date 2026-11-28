const {
    DRIVE_STATUS,
} = require("../constants/enums");
const { todayManila, isWindowPast } = require("../helpers/eventStatus");

const validateCreateDonationDrive = (data) => {
    const {
        title,
        municipality,
        venue,
        driveDate,
        startTime,
        endTime,
        targetDonors,
    } = data;

    if (
        !title ||
        !municipality ||
        !venue ||
        !driveDate ||
        typeof driveDate !== "string" ||
        !startTime ||
        !endTime ||
        targetDonors === undefined
    ) {
        return {
            isValid: false,
            message: "All required fields must be provided.",
        };
    }

    if (
        typeof targetDonors !== "number" ||
        targetDonors <= 0
    ) {
        return {
            isValid: false,
            message: "Target donors must be greater than zero.",
        };
    }

    if (driveDate < todayManila()) {
        return {
            isValid: false,
            message: "The date cannot be in the past.",
        };
    }

    if (isWindowPast(driveDate, startTime, endTime)) {
        return {
            isValid: false,
            message: "The event time window has already passed.",
        };
    }

    return {
        isValid: true,
    };
};

const validateUpdateDonationDrive = (data) => {
    if (Object.keys(data).length === 0) {
        return {
            isValid: false,
            message: "No fields to update.",
        };
    }

    if (
        data.targetDonors !== undefined &&
        (
            typeof data.targetDonors !== "number" ||
            data.targetDonors <= 0
        )
    ) {
        return {
            isValid: false,
            message: "Target donors must be greater than zero.",
        };
    }

    if (
        data.status &&
        !Object.values(DRIVE_STATUS).includes(data.status)
    ) {
        return {
            isValid: false,
            message: "Invalid drive status.",
        };
    }

    return {
        isValid: true,
    };
};

module.exports = {
    validateCreateDonationDrive,
    validateUpdateDonationDrive,
};