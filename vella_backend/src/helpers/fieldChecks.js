// Max lengths for free-text fields people can submit. Absent/null values are
// skipped; presence rules stay in each validator.
const PROFILE_TEXT_LIMITS = {
    firstName: 100,
    lastName: 100,
    middleName: 100,
    nameSuffix: 20,
    dateOfBirth: 30,
    gender: 30,
    mobileNumber: 20,
    region: 150,
    province: 150,
    municipality: 150,
    barangay: 150,
    adminRemarks: 1000,
};

// Returns an error message, or null when every listed field is ok.
const getTextFieldError = (data, limits = PROFILE_TEXT_LIMITS) => {
    for (const [field, max] of Object.entries(limits)) {
        const value = data?.[field];

        if (value === undefined || value === null) continue;

        if (typeof value !== "string") {
            return `${field} must be text.`;
        }

        if (value.length > max) {
            return `${field} must be at most ${max} characters.`;
        }
    }

    return null;
};

module.exports = { getTextFieldError, PROFILE_TEXT_LIMITS };
