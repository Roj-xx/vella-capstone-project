const test = require("node:test");
const assert = require("node:assert/strict");

// Fake Firestore: users/{uid}/eligibilityScreenings/{id} keyed by full path.
const store = new Map();
const docRef = (path) => ({
    get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
    set: async (data) => void store.set(path, data),
    delete: async () => void store.delete(path),
});
const col = (path) => ({ doc: (id) => ({ ...docRef(`${path}/${id}`), collection: (n) => col(`${path}/${id}/${n}`) }) });
require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: {
        admin: {},
        FieldValue: { serverTimestamp: () => "TS" },
        db: { collection: (n) => col(n) },
    },
};

const { getScreening, saveScreening, resetScreening } = require("../src/services/eligibilityScreeningService");

const good = { answers: [true, false], result: "ineligible", failedReason: "Recent tattoo" };

test("returns the empty default when missing", async () => {
    assert.deepEqual(await getScreening("u1", "drive", "e1"), { answers: [], result: null, failedReason: null });
});

test("save then get round-trips", async () => {
    assert.deepEqual(await saveScreening("u1", "drive", "e1", good), good);
    assert.deepEqual(await getScreening("u1", "drive", "e1"), good);
});

test("screening is per user and per kind", async () => {
    await saveScreening("u1", "drive", "e2", good);
    assert.deepEqual((await getScreening("u2", "drive", "e2")).result, null);
    assert.deepEqual((await getScreening("u1", "request", "e2")).result, null);
});

test("rejects invalid input with 400", async () => {
    const bad = [
        ["u1", "other", "e1", good],
        ["u1", "drive", "", good],
        ["u1", "drive", "a/b", good],
        ["u1", "drive", "e1", { ...good, result: "maybe" }],
        ["u1", "drive", "e1", { ...good, answers: [true, "yes"] }],
        ["u1", "drive", "e1", { ...good, answers: "nope" }],
        ["u1", "drive", "e1", { ...good, answers: Array(21).fill(true) }],
        ["u1", "drive", "e1", { ...good, failedReason: "x".repeat(301) }],
        ["u1", "drive", "e1", { ...good, failedReason: 5 }],
    ];
    for (const args of bad) {
        await assert.rejects(saveScreening(...args), (e) => e.status === 400);
    }
    await assert.rejects(getScreening("u1", "bad", "e1"), (e) => e.status === 400);
});

test("accepts null result and failedReason", async () => {
    const empty = { answers: [true], result: null, failedReason: null };
    assert.deepEqual(await saveScreening("u3", "request", "e1", empty), empty);
});

test("reset removes and is idempotent", async () => {
    await saveScreening("u4", "drive", "e1", good);
    await resetScreening("u4", "drive", "e1");
    assert.equal((await getScreening("u4", "drive", "e1")).result, null);
    await resetScreening("u4", "drive", "e1");
});
