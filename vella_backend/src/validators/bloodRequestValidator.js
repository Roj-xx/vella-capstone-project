const {
    BLOOD_TYPES,
    DRIVE_STATUS,
    URGENCY_LEVEL,
} = require("../constants/enums");
const { todayManila, isWindowPast } = require("../helpers/eventStatus");

const validateCreateBloodRequest = (data) => {
    const {
        title,
        bloodTypeNeeded,
        urgencyLevel,
        venue,
        municipality,
        requestDate,
        startTime,
        endTime,
        targetDonors,
    } = data;

    if (
        !title ||
        !bloodTypeNeeded ||
        !urgencyLevel ||
        !venue ||
        !municipality ||
        !requestDate ||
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
        !Object.values(BLOOD_TYPES).includes(
            bloodTypeNeeded
        )
    ) {
        return {
            isValid: false,
            message: "Invalid blood type.",
        };
    }

    if (
        !Object.values(URGENCY_LEVEL).includes(
            urgencyLevel
        )
    ) {
        return {
            isValid: false,
            message: "Invalid urgency level.",
        };
    }

    if (requestDate < todayManila()) {
        return {
            isValid: false,
            message: "The date cannot be in the past.",
        };
    }

    if (isWindowPast(requestDate, startTime, endTime)) {
        return {
            isValid: false,
            message: "The event time window has already passed.",
        };
    }

    return {
        isValid: true,
    };
};

const validateUpdateBloodRequest = (data) => {
    if (Object.keys(data).length === 0) {
        return {
            isValid: false,
            message: "No fields to update.",
        };
    }

    if (
        data.bloodTypeNeeded &&
        !Object.values(BLOOD_TYPES).includes(
            data.bloodTypeNeeded
        )
    ) {
        return {
            isValid: false,
            message: "Invalid blood type.",
        };
    }

    if (
        data.urgencyLevel &&
        !Object.values(URGENCY_LEVEL).includes(
            data.urgencyLevel
        )
    ) {
        return {
            isValid: false,
            message: "Invalid urgency level.",
        };
    }

    if (
        data.status &&
        !Object.values(DRIVE_STATUS).includes(
            data.status
        )
    ) {
        return {
            isValid: false,
            message: "Invalid status.",
        };
    }

    return {
        isValid: true,
    };
};

module.exports = {
    validateCreateBloodRequest,
    validateUpdateBloodRequest,
};