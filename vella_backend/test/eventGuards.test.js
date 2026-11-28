const test = require("node:test");
const assert = require("node:assert/strict");

// Fake transaction: re-reads the "fresh" doc and records updates.
let fresh = null;
const txUpdates = [];
const fakeTx = {
    get: async () => ({ exists: true, data: () => fresh }),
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

const { assertWindowNotPast, assertCanRestart } = require("../src/services/eventStatusSync");

test("assertWindowNotPast", () => {
    const now = new Date("2026-11-28T02:00:00Z"); // 10:00 Manila
    throws400(() => assertWindowNotPast("2026-11-28", "08:00 AM", "09:00 AM", now));
    assertWindowNotPast("2026-11-28", "09:00 AM", "05:00 PM", now);
    assertWindowNotPast("2026-11-29", "08:00 AM", "09:00 AM", now);
    assertWindowNotPast("2026-11-28", "08:00 AM", undefined, now); // end of day
});

test("assertCanRestart blocks processing/completed/cancelled", () => {
    ["upcoming", "ongoing", "rescheduled"].forEach((s) => assertCanRestart(s));
    ["processing", "completed", "cancelled"].forEach((s) => throws400(() => assertCanRestart(s)));
});

test("syncEventStatus survives a failed write-back and a deleted doc", async () => {
    const { db } = require("../src/config/firebase");
    const data = { status: "upcoming", driveDate: "2026-11-28", startTime: "09:00 AM", endTime: "12:00 PM" };
    const at = new Date("2026-11-28T02:00:00Z");
    const orig = db.runTransaction;
    const log = console.error;
    console.error = () => {};
    try {
        db.runTransaction = async () => { throw new Error("write failed"); };
        assert.equal((await syncEventStatus({}, data, "driveDate", at)).status, "ongoing");
        db.runTransaction = (fn) => fn({ get: async () => ({ exists: false, data: () => undefined }), update() { throw new Error("no"); } });
        assert.deepEqual(await syncEventStatus({}, data, "driveDate", at), data);
    } finally {
        db.runTransaction = orig;
        console.error = log;
    }
});
