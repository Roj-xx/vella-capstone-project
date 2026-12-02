const test = require("node:test");
const assert = require("node:assert/strict");

// Tiny in-memory Firestore: just what the analytics report reads and writes.
const tables = {};
const table = (name) => (tables[name] ??= new Map());
const snapshotOf = (name, id) => ({
    id,
    exists: table(name).has(id),
    data: () => structuredClone(table(name).get(id)),
});
const listing = (name, filter = () => true) => ({
    get: async () => ({
        docs: [...table(name)].filter(([, v]) => filter(v)).map(([id]) => snapshotOf(name, id)),
    }),
});

require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: {
        admin: {},
        FieldValue: { serverTimestamp: () => "TS", increment: (n) => ({ __inc: n }) },
        db: {
            collection: (name) => ({
                ...listing(name),
                where: (field, _op, value) => listing(name, (v) => v[field] === value),
                doc: (id) => ({
                    get: async () => snapshotOf(name, id),
                    create: async (data) => {
                        if (table(name).has(id)) throw Object.assign(new Error("exists"), { code: 6 });
                        table(name).set(id, data);
                    },
                    update: async (data) => {
                        const current = table(name).get(id);
                        for (const [key, value] of Object.entries(data)) {
                            current[key] = value && value.__inc !== undefined ? (current[key] ?? 0) + value.__inc : value;
                        }
                    },
                }),
            }),
        },
    },
};

const {
    getAnalyticsReport,
    isMonthClosable,
    projectMonthEnd,
    closeMonthIfDue,
} = require("../src/services/analyticsService");

const reset = () => {
    for (const key of Object.keys(tables)) delete tables[key];
    ["donationDrives", "bloodRequests", "donors", "donationRecords"].forEach(table);
};
const donate = (id, uid, date) =>
    table("donationRecords").set(id, { donorUid: uid, donationDate: date, bloodStatus: "verified", donationType: "drive" });
const NOV = 10; // November, 0-based
const at = (iso) => new Date(`${iso}T04:00:00Z`); // noon in Manila

test("a month closes 5 days into the next month", () => {
    assert.equal(isMonthClosable(2026, NOV, "2026-12-05"), false);
    assert.equal(isMonthClosable(2026, NOV, "2026-12-06"), true);
    assert.equal(isMonthClosable(2026, NOV, "2027-02-01"), true);
    assert.equal(isMonthClosable(2026, 11, "2026-12-30"), false); // the open month never closes
});

test("projection: current month only, from the pace so far", () => {
    assert.equal(projectMonthEnd(40, 2026, NOV, "2026-11-10"), 120); // 4 a day x 30 days
    assert.equal(projectMonthEnd(7, 2026, NOV, "2026-11-02"), null); // too early to say
    assert.equal(projectMonthEnd(40, 2026, NOV - 1, "2026-11-10"), null); // another month
    assert.equal(projectMonthEnd(0, 2026, NOV, "2026-11-15"), 0);
});

test("the open month gets a projection and is not frozen", async () => {
    reset();
    table("donors").set("u1", { bloodType: "O+" });
    donate("r1", "u1", "2026-11-03");
    donate("r2", "u1", "2026-11-05");
    const report = await getAnalyticsReport({ period: "monthly", year: 2026, month: NOV, now: at("2026-11-10") });
    assert.equal(report.summary.totalCollected, 2);
    assert.equal(report.summary.projectedMonthEnd, 6);
    assert.equal(report.selected.closed, false);
    assert.equal(table("reportPeriods")?.size ?? 0, 0);
});

test("a finished month is recorded when it closes, and later changes show up and are noted", async () => {
    reset();
    table("donors").set("u1", { bloodType: "O+" });
    donate("r1", "u1", "2026-11-03");

    const closed = await getAnalyticsReport({ period: "monthly", year: 2026, month: NOV, now: at("2026-12-06") });
    assert.equal(closed.selected.closed, true);
    assert.equal(closed.selected.revisedAt, null);
    assert.equal(closed.summary.totalCollected, 1);
    assert.equal(closed.summary.projectedMonthEnd, undefined);
    assert.equal(table("reportPeriods").size, 1);
    assert.equal(table("reportPeriods").get("2026-11").closedSummary.totalCollected, 1);

    // Nothing changed: no revision is recorded, however often it is viewed.
    await getAnalyticsReport({ period: "monthly", year: 2026, month: NOV, now: at("2026-12-07") });
    assert.equal(table("reportPeriods").get("2026-11").revisions, 0);

    donate("late", "u1", "2026-11-20"); // imported or verified after the close
    const again = await getAnalyticsReport({ period: "monthly", year: 2026, month: NOV, now: at("2026-12-20") });
    assert.equal(again.summary.totalCollected, 2); // the report shows the new record
    assert.ok(again.selected.revisedAt);
    const saved = table("reportPeriods").get("2026-11");
    assert.equal(saved.summary.totalCollected, 2);
    assert.equal(saved.closedSummary.totalCollected, 1); // what it was at closing is kept
    assert.equal(saved.revisions, 1);

    // Viewed again with no further change: still one revision.
    await getAnalyticsReport({ period: "monthly", year: 2026, month: NOV, now: at("2026-12-21") });
    assert.equal(table("reportPeriods").get("2026-11").revisions, 1);
});

test("last month is closed by the staff check only when due and not yet closed", async () => {
    reset();
    table("donors").set("u1", { bloodType: "A+" });
    donate("r1", "u1", "2026-11-03");

    assert.equal(await closeMonthIfDue(2026, NOV, at("2026-12-04")), false); // still in the grace period
    assert.equal(await closeMonthIfDue(2026, NOV, at("2026-12-06")), true);
    assert.equal(await closeMonthIfDue(2026, NOV, at("2026-12-07")), false); // already closed
    assert.equal(table("reportPeriods").get("2026-11").summary.totalCollected, 1);
});

test("yearly and custom reports are unaffected", async () => {
    reset();
    const yearly = await getAnalyticsReport({ period: "yearly", year: 2026, now: at("2027-03-01") });
    assert.equal(yearly.selected.closed, false);
    assert.equal(yearly.summary.projectedMonthEnd, undefined);
    assert.equal(table("reportPeriods").size, 0);
});

test("past donations count in the monthly trend as their own series and in the combined line", async () => {
    reset();
    table("donors").set("u1", { bloodType: "O+" });
    donate("d1", "u1", "2026-10-03");
    table("donationRecords").set("p1", { donorUid: "u1", donationDate: "2026-09-05", bloodStatus: "verified", donationType: "imported" });
    table("donationRecords").set("p2", { donorUid: "u1", donationDate: "2026-09-12", bloodStatus: "verified", donationType: "imported" });

    const report = await getAnalyticsReport({ period: "yearly", year: 2026, now: at("2026-12-20") });
    assert.equal(report.trend.imported[8], 2); // September: only past donations
    assert.equal(report.trend.drives[8], null);
    assert.equal(report.trend.requests[8], null);
    assert.equal(report.trend.combined[8], 2);
    assert.equal(report.trend.combined[9], 1); // October: one drive donation
    assert.equal(report.summary.totalCollected, 3); // units in the period count all of them
});

test("available report years include years with verified donation records", async () => {
    reset();
    table("donationDrives").set("d1", { driveDate: "2026-01-15" });
    table("bloodRequests").set("r1", { requestDate: "2025-02-15" });
    donate("p1", "u1", "2024-06-10");
    table("donationRecords").set("unverified", {
        donationDate: "2023-06-10",
        bloodStatus: "pending",
        donationType: "imported",
    });

    const report = await getAnalyticsReport({ period: "yearly", year: 2026, now: at("2026-12-20") });

    assert.deepEqual(report.filters.availableYears, [2026, 2025, 2024]);
});
