// Pure rules for importing donors from a spreadsheet (no database). Rows are
// standardized first (dates, phone, spellings) and then checked with the same
// validator the Add Donor form uses.

const { BLOOD_TYPES } = require("../constants/enums");
const { normalizeNameParts } = require("./nameHelpers");
const { validateManualDonorCreation } = require("../validators/donorApplicationValidator");
const { normalizeMobileNumber, normalizeDateOfBirth } = require("../services/accountLinkService");

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const text = (value) => String(value ?? "").trim();

// A real calendar date, not in the future, as "YYYY-MM-DD" (or null).
const isoDate = (raw, today = new Date()) => {
    const value = normalizeDateOfBirth(raw);
    if (!ISO_DATE.test(value)) return null;
    const date = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
    return date > today ? null : value;
};

const bloodTypeOf = (raw) => {
    const value = text(raw).toUpperCase().replace(/\s+/g, "");
    if (["NOTAVAILABLE", "NOT_AVAILABLE", "UNKNOWN", "N/A"].includes(value)) {
        return BLOOD_TYPES.NOT_AVAILABLE;
    }
    return value;
};

// Returns { ok: true, data } or { ok: false, reason }.
const standardizeDonorRow = (row = {}, today = new Date()) => {
    const dateOfBirth = isoDate(row.dateOfBirth, today);
    if (!dateOfBirth) return { ok: false, reason: "Birthdate is not a valid date." };

    const lastRaw = text(row.lastDonationDate);
    const lastDonationDate = lastRaw ? isoDate(lastRaw, today) : null;
    if (lastRaw && !lastDonationDate) {
        return { ok: false, reason: "Last donation date is not a valid date." };
    }

    const data = normalizeNameParts({
        firstName: text(row.firstName),
        lastName: text(row.lastName),
        middleName: text(row.middleName),
        nameSuffix: text(row.nameSuffix),
        dateOfBirth,
        gender: text(row.gender).toLowerCase().replace(/\s+/g, "_"),
        mobileNumber: normalizeMobileNumber(row.mobileNumber),
        region: text(row.region),
        province: text(row.province),
        municipality: text(row.municipality),
        barangay: text(row.barangay),
        bloodType: bloodTypeOf(row.bloodType),
        donorType: text(row.donorType).toLowerCase().replace(/\s+/g, "_"),
        lastDonationDate,
    });

    const check = validateManualDonorCreation(data);
    return check.isValid ? { ok: true, data } : { ok: false, reason: check.message };
};

module.exports = { standardizeDonorRow };
