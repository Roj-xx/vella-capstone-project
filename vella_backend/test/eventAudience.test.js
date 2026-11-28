const test = require("node:test");
const assert = require("node:assert/strict");

// Fake Firestore so the real service runs without credentials.
let settingsDoc = null;
let users = [];
require.cache[require.resolve("../src/config/firebase")] = {
    loaded: true,
    exports: {
        admin: {},
        FieldValue: {},
        db: {
            collection: (name) =>
                name === "users"
                    ? {
                          where: (_f, _op, email) => ({
                              get: async () => ({
                                  empty: !users.some((u) => u.email === email),
                                  docs: users
                                      .filter((u) => u.email === email)
                                      .map((u) => ({ id: u.uid, data: () => u })),
                              }),
                          }),
                      }
                    : {
                          doc: () => ({
                              get: async () => ({
                                  exists: settingsDoc !== null,
                                  data: () => settingsDoc,
                              }),
                              set: async (data, opts) => {
                                  settingsDoc = opts?.merge ? { ...settingsDoc, ...data } : data;
                              },
                          }),
                      },
        },
    },
};

const {
    getSystemSettings,
    updateSystemSettings,
} = require("../src/services/systemSettingsService");

test("missing settings doc returns demo defaults", async () => {
    settingsDoc = null;
    assert.deepEqual(await getSystemSettings(), {
        demoMode: true,
        demoRecipientUid: null,
        demoRecipientEmail: null,
    });
});

test("update resolves a known email to its uid (case-insensitive)", async () => {
    settingsDoc = null;
    users = [{ uid: "u1", email: "donor@example.com" }];
    const result = await updateSystemSettings({
        demoMode: false,
        demoRecipientEmail: "Donor@Example.com",
    });
    assert.deepEqual(result, {
        demoMode: false,
        demoRecipientUid: "u1",
        demoRecipientEmail: "donor@example.com",
    });
    assert.deepEqual(await getSystemSettings(), result);
});

test("unknown email rejects with 400", async () => {
    users = [];
    await assert.rejects(updateSystemSettings({ demoRecipientEmail: "nobody@example.com" }), {
        status: 400,
    });
});

test("non-boolean demoMode rejects with 400", async () => {
    await assert.rejects(updateSystemSettings({ demoMode: "yes" }), { status: 400 });
});

test("empty email clears the recipient", async () => {
    settingsDoc = { demoMode: true, demoRecipientUid: "u1", demoRecipientEmail: "a@b.c" };
    const result = await updateSystemSettings({ demoRecipientEmail: "" });
    assert.equal(result.demoRecipientUid, null);
    assert.equal(result.demoRecipientEmail, null);
});

test("demoMode-only update keeps the existing recipient", async () => {
    settingsDoc = { demoMode: true, demoRecipientUid: "u1", demoRecipientEmail: "a@b.c" };
    const result = await updateSystemSettings({ demoMode: false });
    assert.deepEqual(result, { demoMode: false, demoRecipientUid: "u1", demoRecipientEmail: "a@b.c" });
});

test("stored doc missing demoMode reads as true", async () => {
    settingsDoc = { demoRecipientUid: "u1", demoRecipientEmail: "a@b.c" };
    assert.equal((await getSystemSettings()).demoMode, true);
});
