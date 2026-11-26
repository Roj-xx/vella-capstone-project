const test = require("node:test");
const assert = require("node:assert/strict");

// Fake Firestore so the real service runs without credentials.
let docs = [];
require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: {
        admin: {},
        FieldValue: {},
        db: {
            collection: () => ({
                where: (_field, _op, dob) => ({
                    get: async () => ({
                        docs: docs
                            .filter((d) => d.profile.dateOfBirth === dob)
                            .map((d) => ({ id: "ML-1", data: () => d })),
                    }),
                }),
            }),
        },
    },
};

const {
    findManualCandidate,
    buildCandidateInfo,
} = require("../src/services/migrationService");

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

test("app/migrated matches keep the mobile masked; address stays coarse", async () => {
    for (const type of ["app", "migrated"]) {
        docs = [record(type)];
        const info = buildCandidateInfo(
            await findManualCandidate({ ...person, mobileNumber: "09179999999" })
        );
        assert.equal(info.mobileNumber, "09•••••4567");
        assert.equal(info.address, "Boac, Marinduque");
    }
});
