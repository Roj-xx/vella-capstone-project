const test = require("node:test");
const assert = require("node:assert/strict");

// Small in-memory Firestore, plus stubs for rewards and reports.
const store = {};
const table = (name) => (store[name] ??= new Map());
const resolve = (value, old) =>
    value && value.__inc !== undefined ? (old ?? 0) + value.__inc : value;
const apply = (target, fields) => {
    for (const [key, value] of Object.entries(fields)) target[key] = resolve(value, target[key]);
    return target;
};
const pick = (data, field) => field.split(".").reduce((value, key) => value?.[key], data);

const snap = (name, id) => ({
    id,
    exists: table(name).has(id),
    ref: ref(name, id),
    data: () => ({ ...table(name).get(id) }),
});
const ref = (name, id) => ({
    id,
    name,
    get: async () => snap(name, id),
    update: async (data) => put(name, id, data, { merge: true }),
    set: async (data, options) => put(name, id, data, options),
    delete: async () => void table(name).delete(id),
});
const put = (name, id, data, options = {}) => {
    const current = options.merge ? table(name).get(id) ?? {} : {};
    table(name).set(id, apply({ ...current }, data));
};
const query = (name, filters = [], max = Infinity) => ({
    where: (field, _op, value) => query(name, [...filters, [field, value]], max),
    limit: (n) => query(name, filters, n),
    orderBy: () => query(name, filters, max),
    count: () => ({
        get: async () => {
            const { docs } = await query(name, filters, max).get();
            return { data: () => ({ count: docs.length }) };
        },
    }),
    get: async () => {
        const docs = [...table(name).keys()]
            .filter((id) => filters.every(([f, v]) => pick(table(name).get(id), f) === v))
            .slice(0, max)
            .map((id) => snap(name, id));
        return { docs, empty: docs.length === 0 };
    },
});

const rewardsCalls = [];
const fake = (path, exports) => {
    require.cache[require.resolve(path)] = { id: path, filename: path, loaded: true, exports };
};
fake("../src/config/firebase", {
    admin: {},
    FieldValue: { serverTimestamp: () => "TS", increment: (n) => ({ __inc: n }) },
    db: {
        collection: (name) => ({ doc: (id) => ref(name, id), ...query(name) }),
        batch: () => {
            const ops = [];
            return {
                set: (r, data, options) => ops.push(() => put(r.name, r.id, data, options)),
                delete: (r) => ops.push(() => table(r.name).delete(r.id)),
                commit: async () => ops.forEach((op) => op()),
            };
        },
    },
});
fake("../src/services/rewardsService", {
    refreshDonorRewards: async (uid, options) => void rewardsCalls.push([uid, options]),
});

const { importDonations, undoDonationImport } = require("../src/services/donationImportService");
const { undoDonorImport, listDonorImports } = require("../src/services/donorImportService");

const reset = () => {
    for (const key of Object.keys(store)) delete store[key];
    rewardsCalls.length = 0;
    table("users").set("ML-1", { role: "mobile_user", profile: { mobileNumber: "09171234567", dateOfBirth: "1990-03-05" } });
    table("donors").set("ML-1", { donorId: "VL-2026-0011", lastDonationDate: null });
    table("users").set("ML-2", { role: "mobile_user", profile: { mobileNumber: "09181234567", dateOfBirth: "1985-01-02" } });
    table("donors").set("ML-2", { donorId: "VL-2026-0012", lastDonationDate: "2026-11-20" });
};
const run = (rows, batchId = "batch-hist-1") => importDonations("staff-1", { batchId, fileName: "history.xlsx", rows });

test("past donations are saved as verified imported records and update the donor", async () => {
    reset();
    const result = await run([
        { rowNumber: 2, donorId: "vl-2026-0011", donationDate: "2026-10-05", place: "Boac Hospital" },
        { rowNumber: 3, mobileNumber: "9171234567", dateOfBirth: "1990-03-05", donationDate: "2026-07-01", note: "Earlier" },
    ]);
    assert.deepEqual(result.skipped, []);
    assert.equal(result.imported.length, 2);

    const record = table("donationRecords").get("imp_batch-hist-1_2");
    assert.equal(record.donationType, "imported");
    assert.equal(record.bloodStatus, "verified");
    assert.equal(record.referenceId, null);
    assert.equal(record.donorUid, "ML-1");
    assert.equal(record.donorId, "VL-2026-0011");
    assert.equal(record.place, "Boac Hospital");
    assert.equal(record.importBatchId, "batch-hist-1");

    const donor = table("donors").get("ML-1");
    assert.equal(donor.lastDonationDate, "2026-10-05"); // the newest of the two
    assert.ok(donor.nextEligibleDonationDate instanceof Date);

    assert.deepEqual(rewardsCalls, [["ML-1", { notify: false, includeReferrer: false }]]);
    assert.equal(table("donorImports").get("batch-hist-1").kind, "donations");
    assert.equal(table("donorImports").get("batch-hist-1").importedCount, 2);
});

test("a donor's last donation date never moves backward", async () => {
    reset();
    await run([{ rowNumber: 2, donorId: "VL-2026-0012", donationDate: "2026-05-01" }]);
    assert.equal(table("donors").get("ML-2").lastDonationDate, "2026-11-20");
});

test("bad, unknown and repeated rows are skipped with a reason", async () => {
    reset();
    table("donationRecords").set("old", { donorUid: "ML-2", donationDate: "2026-09-09", donationType: "drive" });
    const result = await run([
        { rowNumber: 2, donorId: "VL-2026-0011", donationDate: "not a date" },
        { rowNumber: 3, donorId: "VL-2026-0011", donationDate: "2999-01-01" },
        { rowNumber: 4, donorId: "VL-2026-9999", donationDate: "2026-01-01" },
        { rowNumber: 5, donorId: "nonsense", donationDate: "2026-01-01" },
        { rowNumber: 6, mobileNumber: "09999999999", dateOfBirth: "1990-03-05", donationDate: "2026-01-01" },
        { rowNumber: 7, donationDate: "2026-01-01" },
        { rowNumber: 8, donorId: "VL-2026-0011", donationDate: "2026-02-02" },
        { rowNumber: 9, donorId: "VL-2026-0011", donationDate: "2026-02-02" }, // same as row 8
        { rowNumber: 10, donorId: "VL-2026-0012", donationDate: "2026-09-09" }, // already recorded
    ]);
    assert.deepEqual(result.imported.map((i) => i.rowNumber), [8]);
    const reasons = Object.fromEntries(result.skipped.map((s) => [s.rowNumber, s.reason]));
    assert.match(reasons[2], /not a valid date/);
    assert.match(reasons[3], /not a valid date/);
    assert.match(reasons[4], /No donor has that Donor ID/);
    assert.match(reasons[5], /looks wrong/);
    assert.match(reasons[6], /No donor matches/);
    assert.match(reasons[7], /Give a Donor ID/);
    assert.match(reasons[9], /another row/);
    assert.match(reasons[10], /already has a donation/);
    assert.equal(table("donationRecords").size, 2); // the old one + row 8
});

test("limits: import id and row count", async () => {
    reset();
    await assert.rejects(importDonations("s", { batchId: "x", rows: [{}] }), /Invalid import id/);
    await assert.rejects(importDonations("s", { batchId: "batch-hist-1", rows: [] }), /between 1 and 100/);
});

test("undo removes the batch and puts dates, rewards and reports back", async () => {
    reset();
    await run([
        { rowNumber: 2, donorId: "VL-2026-0011", donationDate: "2026-10-05" },
        { rowNumber: 3, donorId: "VL-2026-0012", donationDate: "2026-11-25" },
    ]);
    assert.equal(table("donors").get("ML-1").lastDonationDate, "2026-10-05");
    rewardsCalls.length = 0;

    const result = await undoDonorImport("staff-1", "batch-hist-1"); // delegates by batch kind
    assert.equal(result.deleted, 2);
    assert.equal(table("donationRecords").size, 0);
    assert.equal(table("donors").get("ML-1").lastDonationDate, null); // had none before
    assert.equal(table("donors").get("ML-1").nextEligibleDonationDate, null);
    assert.equal(table("donors").get("ML-2").lastDonationDate, "2026-11-20"); // back to what it was
    assert.deepEqual(rewardsCalls.map((c) => c[0]).sort(), ["ML-1", "ML-2"]);
    assert.ok(rewardsCalls.every((c) => c[1].notify === false));
    assert.equal(table("donorImports").get("batch-hist-1").undoneCount, 2);
});

test("many rows about one donor work, and a group id ties the file's batches together", async () => {
    reset();
    const dates = ["2026-01-05", "2026-02-05", "2026-03-05", "2026-04-05", "2026-05-05", "2026-06-05", "2026-07-05", "2026-08-05", "2026-09-05", "2026-10-05"];
    const result = await importDonations("staff-1", {
        batchId: "batch-hist-9",
        groupId: "group-file-0001",
        fileName: "history.xlsx",
        rows: dates.map((donationDate, i) => ({ rowNumber: i + 2, mobileNumber: "09171234567", dateOfBirth: "1990-03-05", donationDate })),
    });
    assert.equal(result.imported.length, 10);
    assert.equal(table("donors").get("ML-1").lastDonationDate, "2026-10-05");
    const [entry] = await listDonorImports();
    assert.equal(entry.groupId, "group-file-0001");
    assert.equal(entry.importedCount, 10);
    await importDonations("staff-1", { batchId: "batch-hist-8", groupId: "bad id!", rows: [{ rowNumber: 2, donorId: "VL-2026-0012", donationDate: "2026-06-01" }] });
    assert.equal(table("donorImports").get("batch-hist-8").groupId, undefined); // invalid ids are ignored
});

test("history lists past-donation batches with their kind and what is left", async () => {
    reset();
    await run([{ rowNumber: 2, donorId: "VL-2026-0011", donationDate: "2026-10-05" }]);
    const [entry] = await listDonorImports();
    assert.equal(entry.kind, "donations");
    assert.equal(entry.fileName, "history.xlsx");
    assert.equal(entry.importedCount, 1);
    assert.equal(entry.remaining, 1);
    await undoDonationImport("staff-1", "batch-hist-1");
    assert.equal((await listDonorImports())[0].remaining, 0);
});

test("an unverified donor is found by mobile + name; a verified donor still by mobile + birthdate", async () => {
    reset();
    table("users").set("ML-3", {
        role: "mobile_user",
        profile: { firstName: "JUAN", lastName: "CRUZ", mobileNumber: "09191234567", dateOfBirth: "1990-01-01", dateOfBirthVerified: false },
    });
    table("donors").set("ML-3", { donorId: "VL-2026-0013", lastDonationDate: null });
    const result = await run([
        { rowNumber: 2, mobileNumber: "9191234567", firstName: "Juan", lastName: "Cruz", donationDate: "2026-05-01" },
        { rowNumber: 3, mobileNumber: "9191234567", dateOfBirth: "1990-01-01", donationDate: "2026-05-02" }, // placeholder is not a match
        { rowNumber: 4, mobileNumber: "9191234567", firstName: "Other", lastName: "Person", donationDate: "2026-05-03" },
        { rowNumber: 5, mobileNumber: "9171234567", dateOfBirth: "1990-03-05", donationDate: "2026-05-04" },
    ]);
    assert.deepEqual(result.imported.map((i) => i.rowNumber), [2, 5]);
    assert.deepEqual(result.skipped.map((s) => s.rowNumber), [3, 4]);
    assert.equal(table("donationRecords").get("imp_batch-hist-1_2").donorUid, "ML-3");
    assert.equal(table("donationRecords").get("imp_batch-hist-1_5").donorUid, "ML-1");
});
