const test = require("node:test");
const assert = require("node:assert/strict");

require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: { admin: {}, db: {}, FieldValue: { serverTimestamp: () => "TS" } },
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
    const calls = [];
    const ref = { update: async (d) => calls.push(d) };
    const data = {
        status: "upcoming",
        driveDate: "2026-11-28",
        startTime: "09:00 AM",
        endTime: "12:00 PM",
    };

    const same = await syncEventStatus(ref, data, "driveDate", new Date("2026-11-27T00:00:00Z"));
    assert.equal(same.status, "upcoming");
    assert.equal(calls.length, 0);

    const changed = await syncEventStatus(ref, data, "driveDate", new Date("2026-11-28T02:00:00Z"));
    assert.equal(changed.status, "ongoing");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].status, "ongoing");
    assert.ok("updatedAt" in calls[0]);
});
