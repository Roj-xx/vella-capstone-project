const test = require("node:test");
const assert = require("node:assert/strict");

// Fake transaction: re-reads the "fresh" doc and records updates.
let fresh = null;
const txUpdates = [];
const fakeTx = {
    get: async () => ({ data: () => fresh }),
    update: (_ref, d) => txUpdates.push(d),
};

require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: { admin: {}, db: { runTransaction: (fn) => fn(fakeTx) }, FieldValue: { serverTimestamp: () => "TS" } },
};

const {
    syncEventStatus,
    assertAttendanceAllowed,
    assertCanPostpone,
    assertDateNotPast,
} = require("../src/services/eventStatusSync");

const throws400 = (fn) =>
    assert.throws(fn, (e) => e.statusCode === 400);

test("assertAttendanceAllowed", () => {
    ["ongoing", "processing"].forEach((s) => assertAttendanceAllowed(s));
    ["upcoming", "rescheduled", "completed", "cancelled"].forEach((s) =>
        throws400(() => assertAttendanceAllowed(s))
    );
});

test("assertCanPostpone", () => {
    ["upcoming", "ongoing", "rescheduled"].forEach((s) => assertCanPostpone(s));
    ["completed", "cancelled", "processing"].forEach((s) =>
        throws400(() => assertCanPostpone(s))
    );
});

test("assertDateNotPast uses Manila today", () => {
    const now = new Date("2026-11-28T03:00:00Z"); // 11:00 Manila
    assertDateNotPast("2026-11-28", now);
    assertDateNotPast("2026-11-29", now);
    throws400(() => assertDateNotPast("2026-11-27", now));
});

test("syncEventStatus writes only when the status changed", async () => {
        const ref = {};
    const data = {
        status: "upcoming",
        driveDate: "2026-11-28",
        startTime: "09:00 AM",
        endTime: "12:00 PM",
    };

    const same = await syncEventStatus(ref, data, "driveDate", new Date("2026-11-27T00:00:00Z"));
    assert.equal(same.status, "upcoming");
    assert.equal(txUpdates.length, 0);

    fresh = data;
    const changed = await syncEventStatus(ref, data, "driveDate", new Date("2026-11-28T02:00:00Z"));
    assert.equal(changed.status, "ongoing");
    assert.equal(txUpdates.length, 1);
    assert.equal(txUpdates[0].status, "ongoing");
    assert.ok("updatedAt" in txUpdates[0]);
});

test("syncEventStatus never overwrites a concurrently cancelled/completed doc", async () => {
    const stale = {
        status: "upcoming",
        driveDate: "2026-11-28",
        startTime: "09:00 AM",
        endTime: "12:00 PM",
    };
    for (const status of ["cancelled", "completed"]) {
        txUpdates.length = 0;
        fresh = { ...stale, status };
        const out = await syncEventStatus({}, stale, "driveDate", new Date("2026-11-28T02:00:00Z"));
        assert.equal(out.status, status);
        assert.equal(txUpdates.length, 0);
    }
});
