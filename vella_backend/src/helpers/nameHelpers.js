const normalizeNamePart = (raw) =>
    String(raw ?? "").trim().replace(/\s+/g, " ");

// Uppercases the person name fields so stored profiles stay uniform no
// matter what casing the submitter used. Returns a copy; the nameSuffix and
// all other fields are left untouched.
const normalizeNameParts = (data = {}) => {
    const out = { ...data };
    if (data.firstName !== undefined) {
        out.firstName = normalizeNamePart(data.firstName).toUpperCase();
    }
    if (data.lastName !== undefined) {
        out.lastName = normalizeNamePart(data.lastName).toUpperCase();
    }
    if (data.middleName !== undefined) {
        out.middleName = normalizeNamePart(data.middleName).toUpperCase();
    }
    return out;
};

const buildFullName = ({ firstName, lastName, middleName, nameSuffix } = {}) => {
    // Person name parts are normalized to uppercase here too so that any
    // name comparison (duplicate checks, migration matching, display) is
    // case-insensitive against both historical and newly stored profiles.
    const first = normalizeNamePart(firstName).toUpperCase();
    const last = normalizeNamePart(lastName).toUpperCase();
    const middle = normalizeNamePart(middleName).toUpperCase();
    const suffix = normalizeNamePart(nameSuffix);

    const parts = [];
    if (first) parts.push(first);
    if (middle) parts.push(middle);
    if (last) parts.push(last);
    if (suffix) parts.push(suffix);

    return parts.join(" ");
};

const hasNameParts = ({ firstName, lastName } = {}) =>
    Boolean(normalizeNamePart(firstName) && normalizeNamePart(lastName));

// Returns a profile object with a derived `fullName` for API responses, so the
// stored doc stays slim (no redundant `fullName` field) while callers keep
// reading `.fullName`.
const decorateProfile = (profile = {}) => ({
    ...profile,
    fullName: buildFullName(profile),
});

module.exports = {
    normalizeNamePart,
    normalizeNameParts,
    buildFullName,
    hasNameParts,
    decorateProfile,
};