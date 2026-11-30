// How Firestore documents are written to and read from a backup file. Pure (no
// database), so it can be tested. Timestamps are stored as { __ts: ISO string }
// and come back as Dates, which Firestore saves as Timestamps again.

const encodeValue = (value) => {
    if (value === null || typeof value !== "object") return value;
    if (typeof value.toDate === "function") return { __ts: value.toDate().toISOString() };
    if (value instanceof Date) return { __ts: value.toISOString() };
    if (Array.isArray(value)) return value.map(encodeValue);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encodeValue(item)]));
};

const decodeValue = (value) => {
    if (value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(decodeValue);
    const keys = Object.keys(value);
    if (keys.length === 1 && keys[0] === "__ts") return new Date(value.__ts);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decodeValue(item)]));
};

// Collections are listed in the file as { name: [{ id, data }] }.
const encodeDocument = (id, data) => ({ id, data: encodeValue(data) });
const decodeDocument = (entry) => ({ id: entry.id, data: decodeValue(entry.data) });

module.exports = { encodeValue, decodeValue, encodeDocument, decodeDocument };
