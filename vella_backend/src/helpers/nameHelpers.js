const normalizeNamePart = (raw) =>
    String(raw ?? "").trim().replace(/\s+/g, " ");

const buildFullName = ({ firstName, lastName, middleName } = {}) => {
    const first = normalizeNamePart(firstName);
    const last = normalizeNamePart(lastName);
    const middle = normalizeNamePart(middleName);

    const parts = [];
    if (first) parts.push(first);
    if (middle) parts.push(middle);
    if (last) parts.push(last);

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
    buildFullName,
    hasNameParts,
    decorateProfile,
};