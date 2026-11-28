const test = require("node:test");
const assert = require("node:assert");
const { computeEffectiveStatus, parseEventWindow, todayManila } = require("../src/helpers/eventStatus");

const at = (s) => new Date(`${s}+08:00`);
const ev = (status, extra = {}) => ({ status, date: "2026-12-01", startTime: "09:00 AM", endTime: "01:00 PM", ...extra });

test("upcoming stays upcoming before start", () => {
    assert.strictEqual(computeEffectiveStatus(ev("upcoming"), at("2026-12-01T08:59:00")), "upcoming");
});

test("upcoming becomes ongoing at start", () => {
    assert.strictEqual(computeEffectiveStatus(ev("upcoming"), at("2026-12-01T09:00:00")), "ongoing");
});

test("ongoing/upcoming become processing at and after end", () => {
    assert.strictEqual(computeEffectiveStatus(ev("ongoing"), at("2026-12-01T13:00:00")), "processing");
    assert.strictEqual(computeEffectiveStatus(ev("upcoming"), at("2026-12-05T10:00:00")), "processing");
});

test("rescheduled becomes ongoing at its new start", () => {
    assert.strictEqual(computeEffectiveStatus(ev("rescheduled"), at("2026-12-01T10:00:00")), "ongoing");
});

test("completed, cancelled, processing never change", () => {
    for (const s of ["completed", "cancelled", "processing"]) {
        assert.strictEqual(computeEffectiveStatus(ev(s), at("2027-01-01T10:00:00")), s);
    }
});

test("missing endTime ends at end of day", () => {
    const e = ev("upcoming", { endTime: undefined });
    assert.strictEqual(computeEffectiveStatus(e, at("2026-12-01T23:00:00")), "ongoing");
    assert.strictEqual(computeEffectiveStatus(e, at("2026-12-02T00:00:00")), "processing");
});

test("missing startTime starts at midnight", () => {
    assert.strictEqual(computeEffectiveStatus(ev("upcoming", { startTime: "" }), at("2026-12-01T00:00:00")), "ongoing");
});

test("endTime <= startTime rolls to next day", () => {
    const e = ev("upcoming", { startTime: "10:00 PM", endTime: "02:00 AM" });
    assert.strictEqual(computeEffectiveStatus(e, at("2026-12-02T01:00:00")), "ongoing");
    assert.strictEqual(computeEffectiveStatus(e, at("2026-12-02T02:00:00")), "processing");
});

test("12 AM / 12 PM parse correctly", () => {
    const { start, end } = parseEventWindow("2026-12-01", "12:00 AM", "12:00 PM");
    assert.strictEqual(start.getTime(), at("2026-12-01T00:00:00").getTime());
    assert.strictEqual(end.getTime(), at("2026-12-01T12:00:00").getTime());
});

test("bad input never throws", () => {
    assert.doesNotThrow(() => computeEffectiveStatus(undefined));
    assert.doesNotThrow(() => computeEffectiveStatus({ status: "upcoming", date: "garbage" }));
    assert.strictEqual(computeEffectiveStatus({ status: "upcoming" }), "upcoming");
});

test("todayManila rolls over at 16:00Z", () => {
    assert.strictEqual(todayManila(new Date("2026-12-01T17:30:00Z")), "2026-12-02");
});
