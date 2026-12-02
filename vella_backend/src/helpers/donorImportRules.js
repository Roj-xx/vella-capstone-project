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

const MIN_AGE = 18;
const MAX_AGE = 65;

// Old paper records have only the donor's age on a reference date. Returns
// { dateOfBirth } (placeholder Jan 1 of year - age) or { reason }.
const placeholderBirthdate = (row, today) => {
    const ageText = text(row.age);
    if (!ageText) return { reason: "Give a birthdate or an age." };
    const age = /^\d+$/.test(ageText) ? Number(ageText) : NaN;
    if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
        return { reason: `Age must be a whole number from ${MIN_AGE} to ${MAX_AGE}.` };
    }
    const reference = isoDate(row.ageReferenceDate, today);
    if (!reference) return { reason: "The date the age was recorded is missing or not a valid date." };
    const year = Number(reference.slice(0, 4)) - age;
    if (year < 1900) return { reason: "Age and date give a birth year before 1900." };
    return { dateOfBirth: `${year}-01-01` };
};

// Returns { ok: true, data } or { ok: false, reason }.
const standardizeDonorRow = (row = {}, today = new Date()) => {
    let dateOfBirth = isoDate(row.dateOfBirth, today);
    let verified = true;
    if (!dateOfBirth) {
        // A typed but wrong birthdate stays an error unless an age is given.
        if (text(row.dateOfBirth) && !text(row.age)) {
            return { ok: false, reason: "Birthdate is not a valid date." };
        }
        const placeholder = placeholderBirthdate(row, today);
        if (!placeholder.dateOfBirth) return { ok: false, reason: placeholder.reason };
        dateOfBirth = placeholder.dateOfBirth;
        verified = false;
    }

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
    if (!check.isValid) return { ok: false, reason: check.message };
    if (!verified) data.dateOfBirthVerified = false; // only ever written as false
    return { ok: true, data };
};

module.exports = { standardizeDonorRow };
