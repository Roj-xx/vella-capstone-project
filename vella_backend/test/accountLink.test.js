const test = require("node:test");
const assert = require("node:assert/strict");

// Fake Firestore so the real service runs without credentials.
let docs = [];
const createdAuthUsers = [];
const updates = [];
require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: {
        admin: {
            auth: () => ({
                getUser: async () => { throw new Error("no auth user"); },
                createUser: async (user) => { createdAuthUsers.push(user); },
            }),
        },
        FieldValue: { serverTimestamp: () => "TS" },
        db: {
            collection: () => ({
                doc: (id) => ({
                    update: async (data) => { updates.push([id, data]); },
                    get: async () => ({ data: () => ({ ...docs[0] }) }),
                }),
                where: (field, _op, value) => ({
                    get: async () => ({
                        docs: docs
                            .map((d, i) => ({ id: `ML-${i + 1}`, data: () => d }))
                            .filter((d) => field.split(".").reduce((v, k) => v?.[k], d.data()) === value),
                    }),
                }),
            }),
        },
    },
};

process.env.OTP_SECRET = "test-secret";
let texts = [];
let smsOk = true;
require.cache[require.resolve("../src/services/smsService")] = {
    loaded: true,
    exports: { sendSms: async (number, message) => (texts.push({ number, message }), { ok: smsOk }) },
};

const {
    findManualCandidate,
    buildCandidateInfo,
    sendLinkOtp,
    linkManualAccount,
} = require("../src/services/accountLinkService");
const { makeOtp, verifyOtp, WINDOW_MS } = require("../src/helpers/accountLinkOtp");

const person = {
    firstName: "Juan",
    lastName: "Cruz",
    middleName: "",
    nameSuffix: "",
    mobileNumber: "09171234567",
    dateOfBirth: "2000-01-05",
};
const record = (registrationType) => ({
    role: "mobile_user",
    registrationType,
    profile: { ...person, barangay: "Tampus", municipality: "Boac", province: "Marinduque" },
});

test("old APKs can claim: the number returned for a walk-in matches again", async () => {
    docs = [record("manual")];
    const info = buildCandidateInfo(await findManualCandidate(person));
    const again = await findManualCandidate({ ...person, mobileNumber: info.mobileNumber });
    assert.equal(again?.registrationType, "manual");
});

test("a walk-in record is not matched without its stored number", async () => {
    docs = [record("manual")];
    for (const mobileNumber of ["09179999999", "", undefined]) {
        assert.equal(await findManualCandidate({ ...person, mobileNumber }), null);
    }
});

test("app/linked matches keep the mobile masked; address stays coarse", async () => {
    for (const type of ["app", "linked"]) {
        docs = [record(type)];
        const info = buildCandidateInfo(
            await findManualCandidate({ ...person, mobileNumber: "09179999999" })
        );
        assert.equal(info.mobileNumber, "09•••••4567");
        assert.equal(info.address, "Boac, Marinduque");
    }
});

test("otp: valid for 2 windows, then expires; wrong code and other record fail", () => {
    const now = 1_000_000 * WINDOW_MS;
    const code = makeOtp("ML-1", now);
    assert.match(code, /^\d{6}$/);
    assert.equal(verifyOtp("ML-1", code, now), true);
    assert.equal(verifyOtp("ML-1", code, now + WINDOW_MS), true);
    assert.equal(verifyOtp("ML-1", code, now + 2 * WINDOW_MS), false);
    assert.equal(verifyOtp("ML-1", "000000" === code ? "111111" : "000000", now), false);
    assert.equal(verifyOtp("ML-2", code, now), false);
    assert.equal(verifyOtp("ML-1", "", now), false);
});

test("otp: no secret fails closed", () => {
    assert.throws(() => makeOtp("ML-1", Date.now(), ""), /not available/);
    assert.throws(() => verifyOtp("ML-1", "123456", Date.now(), ""), /not available/);
});

test("sendLinkOtp texts the saved number once per minute", async () => {
    docs = [record("manual")];
    texts = [];
    smsOk = true;
    const now = 5_000_000_000;
    const result = await sendLinkOtp(person, { now });
    assert.equal(texts.length, 1);
    assert.equal(texts[0].number, "09171234567");
    assert.match(texts[0].message, /^VELLA: Your code to link your donor record is \d{6}\./);
    assert.equal(result.sentTo, "09•••••4567");
    await assert.rejects(sendLinkOtp(person, { now: now + 1000 }), /wait/);
    assert.equal(texts.length, 1);
});

test("sendLinkOtp refuses app records, unknown people and failed texts", async () => {
    docs = [record("app")];
    await assert.rejects(sendLinkOtp(person, { now: 9_000_000_000 }), /already exists/);
    docs = [];
    await assert.rejects(sendLinkOtp(person, { now: 9_000_000_000 }), /No matching/);
    docs = [record("manual")];
    smsOk = false;
    await assert.rejects(sendLinkOtp(person, { now: 9_900_000_000 }), /couldn't send/);
});

test("claiming a record needs the right code", async () => {
    docs = [record("manual")];
    const claim = (otp) =>
        linkManualAccount({ ...person, email: "juan@example.com", password: "Passw0rd!x", otp });
    for (const otp of [undefined, "", "abcdef"]) {
        await assert.rejects(claim(otp), /Invalid or expired verification code/);
    }
});

test("imported records can be claimed like staff-added ones, with the number kept unmasked", async () => {
    docs = [record("imported")];
    const candidate = await findManualCandidate(person);
    assert.equal(candidate?.registrationType, "imported");
    assert.equal(buildCandidateInfo(candidate).mobileNumber, "09171234567");
    // Without the stored number it is not matched, same as a manual record.
    assert.equal(await findManualCandidate({ ...person, mobileNumber: "09179999999" }), null);

    texts = [];
    smsOk = true;
    const result = await sendLinkOtp(person, { now: 20_000_000_000 });
    assert.equal(texts.length, 1);
    assert.equal(result.sentTo, "09•••••4567");
});

test("a donor can claim an imported record with the right code and it becomes linked", async () => {
    docs = [record("imported")];
    createdAuthUsers.length = updates.length = 0;
    const claim = (otp) =>
        linkManualAccount({ ...person, email: "Juan@Example.com", password: "Passw0rd!x", otp });

    await assert.rejects(claim("000000" === makeOtp("ML-1") ? "111111" : "000000"), /Invalid or expired/);
    assert.equal(createdAuthUsers.length, 0); // nothing is created on a wrong code

    await claim(makeOtp("ML-1"));
    assert.equal(createdAuthUsers.length, 1);
    assert.equal(createdAuthUsers[0].uid, "ML-1");
    assert.equal(createdAuthUsers[0].email, "juan@example.com");
    assert.equal(updates[0][0], "ML-1");
    assert.equal(updates[0][1].registrationType, "linked");
});

// ---- unverified (age-only imported) records ----
const unverified = (overrides = {}) => ({
    role: "mobile_user",
    registrationType: "imported",
    profile: { ...person, dateOfBirth: "1990-01-01", dateOfBirthVerified: false },
    ...overrides,
});
const typedWrongDob = { ...person, dateOfBirth: "1985-06-15" };

test("unverified record is found by mobile + name, whatever birthdate was typed", async () => {
    docs = [unverified()];
    const candidate = await findManualCandidate(typedWrongDob);
    assert.equal(candidate?.uid, "ML-1");
    assert.equal(buildCandidateInfo(candidate).dateOfBirthVerified, false);
});

test("unverified record: wrong mobile or wrong name is not found", async () => {
    docs = [unverified()];
    assert.equal(await findManualCandidate({ ...typedWrongDob, mobileNumber: "09179999999" }), null);
    assert.equal(await findManualCandidate({ ...typedWrongDob, lastName: "Reyes" }), null);
});

test("unverified record: more than one match is never guessed", async () => {
    docs = [unverified(), unverified()];
    await assert.rejects(findManualCandidate(typedWrongDob), /contact the blood bank/);
    await assert.rejects(sendLinkOtp(typedWrongDob, { now: 30_000_000_000 }), /contact the blood bank/);
});

test("unverified record: OTP is still required and the right one links", async () => {
    docs = [unverified()];
    createdAuthUsers.length = updates.length = 0;
    const claim = (otp) =>
        linkManualAccount({ ...typedWrongDob, email: "juan@example.com", password: "Passw0rd!x", otp });
    await assert.rejects(claim("000000" === makeOtp("ML-1") ? "111111" : "000000"), /Invalid or expired/);
    assert.equal(createdAuthUsers.length, 0);
    await assert.rejects(
        linkManualAccount({ ...typedWrongDob, mobileNumber: "09179999999", email: "a@b.co", password: "x", otp: makeOtp("ML-1") }),
        /No matching/
    );
    await claim(makeOtp("ML-1"));
    assert.equal(createdAuthUsers[0].uid, "ML-1");
    assert.equal(updates[0][1].registrationType, "linked");
});

test("verified record still needs the right birthdate; flag true or absent is verified", async () => {
    docs = [record("imported")];
    assert.equal(await findManualCandidate({ ...person, dateOfBirth: "1985-06-15" }), null);
    assert.equal(buildCandidateInfo(await findManualCandidate(person)).dateOfBirthVerified, true);
    docs = [{ ...record("imported"), profile: { ...record("imported").profile, dateOfBirthVerified: true } }];
    assert.equal(buildCandidateInfo(await findManualCandidate(person)).dateOfBirthVerified, true);
});

test("a placeholder birthdate never matches a typed one (duplicate detection)", async () => {
    docs = [unverified({ registrationType: "app" })];
    assert.equal(await findManualCandidate({ ...person, dateOfBirth: "1990-01-01" }), null);
    const { getDuplicateEmail } = require("../src/services/accountLinkService");
    assert.equal(await getDuplicateEmail({ ...person, dateOfBirth: "1990-01-01" }), null);
});
