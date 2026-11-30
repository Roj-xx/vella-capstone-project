const test = require("node:test");
const assert = require("node:assert/strict");
const { encodeValue, decodeValue, encodeDocument, decodeDocument } = require("../src/helpers/backupFormat");

// Stands in for a Firestore Timestamp.
const stamp = (iso) => ({ toDate: () => new Date(iso) });

test("timestamps survive a trip through the backup format as the same instant", () => {
    const original = {
        donorId: "VL-2026-0011",
        verifiedAt: stamp("2026-11-30T05:31:50.000Z"),
        profile: { dateOfBirth: "1990-03-05", points: 0, tags: ["a", { when: stamp("2026-01-02T03:04:05.000Z") }] },
        lastLogin: null,
    };
    const stored = JSON.parse(JSON.stringify(encodeDocument("ML-2026-0011", original)));
    assert.deepEqual(stored.data.verifiedAt, { __ts: "2026-11-30T05:31:50.000Z" });

    const restored = decodeDocument(stored);
    assert.equal(restored.id, "ML-2026-0011");
    assert.equal(restored.data.verifiedAt.toISOString(), "2026-11-30T05:31:50.000Z");
    assert.equal(restored.data.profile.tags[1].when.toISOString(), "2026-01-02T03:04:05.000Z");
    assert.equal(restored.data.profile.dateOfBirth, "1990-03-05");
    assert.equal(restored.data.lastLogin, null);
});

test("plain values and look-alike objects are left alone", () => {
    const value = { a: 1, b: "x", c: false, d: [1, 2], e: { __ts: "x", other: 1 } };
    assert.deepEqual(decodeValue(encodeValue(value)), value);
    assert.equal(encodeValue(undefined), undefined);
});
