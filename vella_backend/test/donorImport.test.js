const test = require("node:test");
const assert = require("node:assert/strict");

// Small in-memory Firestore so the real import service runs without credentials.
const store = {};
const table = (name) => (store[name] ??= new Map());
const resolve = (value, old) =>
    value && value.__inc !== undefined
        ? (old ?? 0) + value.__inc
        : value && value.__union
        ? [...new Set([...(old ?? []), ...value.__union])]
        : value;
const applyFields = (target, fields) => {
    for (const [key, value] of Object.entries(fields)) target[key] = resolve(value, target[key]);
    return target;
};
const pick = (data, field) => field.split(".").reduce((value, key) => value?.[key], data);

const docRef = (name, id) => ({
    id,
    path: `${name}/${id}`,
    get: async () => snap(name, id),
    set: async (data, options) => write(name, id, data, options),
    update: async (data) => write(name, id, data, { merge: true }),
    delete: async () => void table(name).delete(id),
});
const snap = (name, id) => ({
    id,
    exists: table(name).has(id),
    ref: docRef(name, id),
    data: () => structuredClone(table(name).get(id)),
});
const write = (name, id, data, options = {}) => {
    const current = options.merge ? table(name).get(id) ?? {} : {};
    table(name).set(id, applyFields({ ...current }, data));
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

require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: {
        admin: {},
        FieldValue: {
            serverTimestamp: () => "TS",
            increment: (n) => ({ __inc: n }),
            arrayUnion: (...values) => ({ __union: values }),
        },
        db: {
            collection: (name) => ({ doc: (id) => docRef(name, id), ...query(name) }),
            runTransaction: async (fn) =>
                fn({
                    get: async (ref) => ref.get(),
                    set: (ref, data, options) => write(ref.path.split("/")[0], ref.id, data, options),
                    update: (ref, data) => write(ref.path.split("/")[0], ref.id, data, { merge: true }),
                }),
            recursiveDelete: async (ref) => void table(ref.path.split("/")[0]).delete(ref.id),
            batch: () => {
                const deletes = [];
                return {
                    delete: (ref) => deletes.push(ref),
                    commit: async () => deletes.forEach((ref) => table(ref.path.split("/")[0]).delete(ref.id)),
                };
            },
        },
    },
};

const { importDonors, undoDonorImport, listDonorImports } = require("../src/services/donorImportService");
const { standardizeDonorRow } = require("../src/helpers/donorImportRules");
const { isUnlinkedImport } = require("../src/helpers/donorHelpers");

const row = (overrides = {}) => ({
    firstName: "Juan",
    lastName: "Cruz",
    dateOfBirth: "1/5/2000",
    gender: "Male",
    mobileNumber: "9171234567",
    region: "Region IV-B",
    province: "Marinduque",
    municipality: "Boac",
    barangay: "Tampus",
    bloodType: "o+",
    donorType: "First time",
    ...overrides,
});

const reset = () => {
    for (const key of Object.keys(store)) delete store[key];
    table("system").set("donorCounter", { donorCounter: 10 });
    table("system").set("manualUserCounter", { manualUserCounter: 20 });
};

test("rows are standardized: dates, phone, spellings", () => {
    const { ok, data } = standardizeDonorRow(row({ lastDonationDate: "2026-08-27" }));
    assert.equal(ok, true);
    assert.equal(data.dateOfBirth, "2000-01-05");
    assert.equal(data.mobileNumber, "09171234567");
    assert.equal(data.firstName, "JUAN");
    assert.equal(data.gender, "male");
    assert.equal(data.bloodType, "O+");
    assert.equal(data.donorType, "first_time");
    assert.equal(standardizeDonorRow(row({ mobileNumber: "+63 917 123 4567" })).data.mobileNumber, "09171234567");
    assert.equal(standardizeDonorRow(row({ gender: "Prefer not to say" })).data.gender, "prefer_not_to_say");
    assert.equal(standardizeDonorRow(row({ bloodType: "Not available" })).data.bloodType, "not_available");
});

test("bad rows say why", () => {
    const reason = (overrides) => standardizeDonorRow(row(overrides)).reason;
    assert.match(reason({ dateOfBirth: "13/45/2000" }), /Birthdate/);
    assert.match(reason({ dateOfBirth: "2999-01-01" }), /Birthdate/);
    assert.match(reason({ lastDonationDate: "soon" }), /Last donation date/);
    assert.match(reason({ mobileNumber: "9.17E+09" }), /mobile/i);
    assert.match(reason({ bloodType: "Z+" }), /blood type/i);
    assert.match(reason({ firstName: "" }), /required/i);
    assert.match(reason({ donorType: "sometimes" }), /donor type/i);
});

test("import creates donors like the Add Donor form and advances the counters", async () => {
    reset();
    const result = await importDonors("staff-1", {
        batchId: "batch-0001",
        rows: [
            { rowNumber: 2, ...row() },
            { rowNumber: 3, ...row({ firstName: "Ana", mobileNumber: "09181234567", lastDonationDate: "2026-08-27" }) },
        ],
    });
    const year = new Date().getFullYear();
    assert.deepEqual(result.skipped, []);
    assert.equal(result.imported[0].uid, `ML-${year}-0021`);
    assert.equal(result.imported[1].donorId, `VL-${year}-0012`);

    const user = table("users").get(`ML-${year}-0021`);
    assert.equal(user.registrationType, "imported");
    assert.equal(user.donorStatus, "verified");
    assert.equal(user.role, "mobile_user");
    assert.equal(user.importBatchId, "batch-0001");
    assert.equal(user.profile.dateOfBirth, "2000-01-05");
    assert.equal(table("donors").get(`ML-${year}-0021`).verifiedBy, "staff-1");
    assert.ok(table("donors").get(`ML-${year}-0022`).nextEligibleDonationDate instanceof Date);
    assert.equal(table("system").get("donorCounter").donorCounter, 12);
    assert.equal(table("system").get("manualUserCounter").manualUserCounter, 22);
    assert.equal(table("donorImports").get("batch-0001").importedCount, 2);
});

test("duplicates and bad rows are skipped and reported; nothing existing changes", async () => {
    reset();
    await importDonors("staff-1", { batchId: "batch-0001", rows: [row()] });
    const before = structuredClone([...table("users").values()]);

    const result = await importDonors("staff-1", {
        batchId: "batch-0002",
        rows: [
            { rowNumber: 2, ...row() }, // already in the database
            { rowNumber: 3, ...row({ firstName: "Ana", mobileNumber: "09181234567" }) },
            { rowNumber: 4, ...row({ firstName: "Ana", mobileNumber: "09181234567" }) }, // same as row 3
            { rowNumber: 5, ...row({ dateOfBirth: "nope" }) },
        ],
    });

    assert.equal(result.imported.length, 1);
    assert.deepEqual(
        result.skipped.map((s) => s.rowNumber).sort(),
        [2, 4, 5]
    );
    assert.match(result.skipped.find((s) => s.rowNumber === 2).reason, /already exists/);
    assert.match(result.skipped.find((s) => s.rowNumber === 4).reason, /another row/);
    assert.deepEqual([...table("users").values()].slice(0, 1), before);
    assert.equal(table("users").size, 2);
});

test("import limits: batch id and row count", async () => {
    reset();
    await assert.rejects(importDonors("s", { batchId: "x", rows: [row()] }), /Invalid import id/);
    await assert.rejects(importDonors("s", { batchId: "batch-0001", rows: [] }), /between 1 and 100/);
    await assert.rejects(
        importDonors("s", { batchId: "batch-0001", rows: Array(101).fill(row()) }),
        /between 1 and 100/
    );
    reset();
    table("system").delete("donorCounter");
    await assert.rejects(importDonors("s", { batchId: "batch-0001", rows: [row()] }), /counter/);
    assert.equal(table("users").size, 0);
});

test("undo removes only untouched imported donors", async () => {
    reset();
    const { imported } = await importDonors("staff-1", {
        batchId: "batch-0001",
        rows: [
            row(),
            row({ firstName: "Ana", mobileNumber: "09181234567" }),
            row({ firstName: "Ben", mobileNumber: "09191234567" }),
        ],
    });
    const [plain, linked, active] = imported.map((item) => item.uid);
    table("users").get(linked).registrationType = "linked";
    table("donationRecords").set("rec-1", { donorUid: active });

    const result = await undoDonorImport("staff-1", "batch-0001");
    assert.equal(result.deleted, 1);
    assert.equal(table("users").has(plain), false);
    assert.equal(table("donors").has(plain), false);
    assert.deepEqual(
        result.kept.map((k) => k.uid).sort(),
        [linked, active].sort()
    );
    assert.equal(table("users").has(linked), true);
    assert.equal(table("users").has(active), true);
    assert.equal(table("donorImports").get("batch-0001").undoneCount, 1);
});

test("unlinked imported donors are the ones kept out of SMS", () => {
    assert.equal(isUnlinkedImport({ registrationType: "imported" }), true);
    assert.equal(isUnlinkedImport({ importBatchId: "b1", registrationType: "linked" }), false);
    assert.equal(isUnlinkedImport({ registrationType: "manual" }), false); // staff-added by hand
    assert.equal(isUnlinkedImport({ registrationType: "app" }), false);
});

test("a group id is stored on the first chunk and listed", async () => {
    reset();
    table("users").set("staff-1", { profile: { firstName: "Ana", lastName: "Reyes" } });
    await importDonors("staff-1", { batchId: "batch-0001", groupId: "group-file-0001", fileName: "f.xlsx", rows: [row()] });
    await importDonors("staff-1", { batchId: "batch-0001", groupId: "other-group-01", fileName: "f.xlsx", rows: [row({ firstName: "Ana", mobileNumber: "09181234567" })] });
    const [entry] = await listDonorImports();
    assert.equal(entry.groupId, "group-file-0001"); // set once, by the first chunk
});

test("history: the first chunk stamps the import, later chunks keep it; list shows what is left", async () => {
    reset();
    table("users").set("staff-1", { profile: { firstName: "Ana", lastName: "Reyes" } });
    await importDonors("staff-1", { batchId: "batch-0001", fileName: " donors-nov.xlsx ", rows: [row()] });
    const stamped = structuredClone(table("donorImports").get("batch-0001"));
    assert.equal(stamped.fileName, "donors-nov.xlsx");
    assert.ok(stamped.createdAt);

    await importDonors("staff-1", {
        batchId: "batch-0001",
        fileName: "other.xlsx",
        rows: [row({ firstName: "Ana", mobileNumber: "09181234567" })],
    });
    assert.equal(table("donorImports").get("batch-0001").fileName, "donors-nov.xlsx"); // unchanged
    assert.equal(table("donorImports").get("batch-0001").importedCount, 2);

    const [entry] = await listDonorImports();
    assert.equal(entry.batchId, "batch-0001");
    assert.equal(entry.fileName, "donors-nov.xlsx");
    assert.equal(entry.createdByName, "ANA REYES");
    assert.equal(entry.importedCount, 2);
    assert.equal(entry.remaining, 2);
    assert.equal(entry.undoneAt, null);

    await undoDonorImport("staff-1", "batch-0001");
    const [after] = await listDonorImports();
    assert.equal(after.remaining, 0);
    assert.equal(after.undoneCount, 2);
});

const numbersOf = () => ({
    donor: table("system").get("donorCounter"),
    manual: table("system").get("manualUserCounter"),
});

test("ID numbers of an undone import are reused by the next import", async () => {
    reset();
    const year = new Date().getFullYear();
    const first = await importDonors("staff-1", {
        batchId: "batch-0001",
        rows: [row(), row({ firstName: "Ana", mobileNumber: "09181234567" })],
    });
    assert.deepEqual(first.imported.map((i) => i.donorId), [`VL-${year}-0011`, `VL-${year}-0012`]);

    await undoDonorImport("staff-1", "batch-0001");
    assert.deepEqual(numbersOf().donor.releasedNumbers.sort(), [11, 12]);
    assert.deepEqual(numbersOf().manual.releasedNumbers.sort(), [21, 22]);

    const second = await importDonors("staff-1", {
        batchId: "batch-0002",
        rows: [row({ firstName: "Ben", mobileNumber: "09191234567" }), row({ firstName: "Cy", mobileNumber: "09201234567" })],
    });
    assert.deepEqual(second.imported.map((i) => i.donorId), [`VL-${year}-0011`, `VL-${year}-0012`]);
    assert.deepEqual(second.imported.map((i) => i.uid), [`ML-${year}-0021`, `ML-${year}-0022`]);
    assert.equal(numbersOf().donor.donorCounter, 12); // the counter did not move
    assert.deepEqual(numbersOf().donor.releasedNumbers, []);
    assert.equal(table("users").size, 2);
});

test("freed numbers are used first, then the counter continues", async () => {
    reset();
    const year = new Date().getFullYear();
    await importDonors("staff-1", {
        batchId: "batch-0001",
        rows: [row(), row({ firstName: "Ana", mobileNumber: "09181234567" }), row({ firstName: "Ben", mobileNumber: "09191234567" })],
    });
    // Only the first donor (11) is freed; the other two stay.
    const [first, second, third] = [...table("users").keys()];
    table("users").get(second).registrationType = "linked";
    table("users").get(third).registrationType = "linked";
    await undoDonorImport("staff-1", "batch-0001");
    assert.deepEqual(numbersOf().donor.releasedNumbers, [11]);
    assert.equal(table("users").has(first), false);

    const next = await importDonors("staff-1", {
        batchId: "batch-0002",
        rows: [row({ firstName: "Cy", mobileNumber: "09201234567" }), row({ firstName: "Di", mobileNumber: "09211234567" })],
    });
    assert.deepEqual(next.imported.map((i) => i.donorId), [`VL-${year}-0011`, `VL-${year}-0014`]);
    assert.equal(numbersOf().donor.donorCounter, 14);
});

test("a freed number that is somehow still in use is never overwritten", async () => {
    reset();
    const year = new Date().getFullYear();
    table("users").set(`ML-${year}-0021`, { profile: { firstName: "KEEP" } });
    table("system").get("manualUserCounter").releasedNumbers = [21];
    await assert.rejects(
        importDonors("staff-1", { batchId: "batch-0001", rows: [row()] }),
        /ID conflict/
    );
    assert.deepEqual(table("users").get(`ML-${year}-0021`), { profile: { firstName: "KEEP" } });
    assert.equal(numbersOf().donor.donorCounter, 10);
});

// ---- age-only (unverified birthdate) rows ----
const ageRow = (overrides = {}) =>
    row({ dateOfBirth: "", age: "34", ageReferenceDate: "2024-06-10", ...overrides });

test("age-only row gets a Jan 1 placeholder from the reference year and is flagged unverified", () => {
    const { ok, data } = standardizeDonorRow(ageRow());
    assert.equal(ok, true);
    assert.equal(data.dateOfBirth, "1990-01-01");
    assert.equal(data.dateOfBirthVerified, false);
    assert.equal(standardizeDonorRow(ageRow({ age: 34 })).data.dateOfBirth, "1990-01-01");
});

test("a real birthdate wins over age and stays verified (no flag written)", () => {
    const { ok, data } = standardizeDonorRow(ageRow({ dateOfBirth: "1/5/2000" }));
    assert.equal(ok, true);
    assert.equal(data.dateOfBirth, "2000-01-05");
    assert.equal("dateOfBirthVerified" in data, false);
});

test("bad age rows say why", () => {
    const reason = (overrides) => standardizeDonorRow(ageRow(overrides)).reason;
    assert.match(reason({ age: "" }), /birthdate or an age/);
    for (const age of ["17", "66", "abc", "34.5", "-20", "0"]) assert.match(reason({ age }), /whole number from 18 to 65/);
    assert.match(reason({ ageReferenceDate: "" }), /date the age was recorded/);
    assert.match(reason({ ageReferenceDate: "nope" }), /date the age was recorded/);
    assert.match(reason({ ageReferenceDate: "2999-01-01" }), /date the age was recorded/);
    assert.match(reason({ ageReferenceDate: "1930-01-01", age: "40" }), /before 1900/);
    assert.match(reason({ dateOfBirth: "13/45/2000", age: "" }), /Birthdate/);
});

test("age-only import saves the flag only on unverified donors; real-DOB donors are unchanged", async () => {
    reset();
    const result = await importDonors("staff-1", {
        batchId: "batch-0002",
        rows: [
            { rowNumber: 2, ...ageRow() },
            { rowNumber: 3, ...row({ firstName: "Ana", mobileNumber: "09181234567" }) },
            { rowNumber: 4, ...ageRow({ firstName: "Bad", mobileNumber: "09191234567", age: "12" }) },
        ],
    });
    assert.equal(result.imported.length, 2);
    assert.equal(result.skipped.length, 1);
    assert.equal(result.skipped[0].rowNumber, 4);
    const [a, b] = result.imported.map((item) => table("users").get(item.uid).profile);
    assert.equal(a.dateOfBirth, "1990-01-01");
    assert.equal(a.dateOfBirthVerified, false);
    assert.equal("dateOfBirthVerified" in b, false);
});

test("re-importing the same age-only file is detected as already existing", async () => {
    reset();
    await importDonors("staff-1", { batchId: "batch-0003", rows: [ageRow()] });
    const again = await importDonors("staff-1", { batchId: "batch-0004", rows: [ageRow()] });
    assert.equal(again.imported.length, 0);
    assert.equal(again.skipped[0].reason, "Donor already exists.");
    const twice = await importDonors("staff-1", {
        batchId: "batch-0005",
        rows: [ageRow({ firstName: "Dup" }), ageRow({ firstName: "Dup" })],
    });
    assert.match(twice.skipped[0].reason, /same name, mobile number and age/);
});

test("profile updates: a new valid birthdate verifies; unchanged, invalid or client-only true does not", () => {
    const { applyBirthdateVerification: apply } = require("../src/helpers/donorHelpers");
    const current = { dateOfBirth: "1990-01-01", dateOfBirthVerified: false };
    const run = (data, cur = current) => apply(cur, { ...cur }, data).dateOfBirthVerified;
    assert.equal(run({ dateOfBirth: "1991-04-02" }), true);
    assert.equal(run({ dateOfBirth: "04/02/1991" }), true);
    assert.equal(run({ dateOfBirth: "1990-01-01" }), false); // same value, no explicit confirm
    assert.equal(run({ dateOfBirth: "1990-01-01", dateOfBirthVerified: true }), true);
    assert.equal(run({ dateOfBirth: "not a date", dateOfBirthVerified: true }), false);
    assert.equal(run({ dateOfBirthVerified: true }), false); // flag alone is ignored
    assert.equal(run({ firstName: "X" }), false);
    assert.equal(run({ dateOfBirth: "2999-01-01" }), false);
    assert.equal(run({ dateOfBirth: "1990-01-01", dateOfBirthVerified: true }, { dateOfBirth: "1990-01-01" }), undefined);
});
