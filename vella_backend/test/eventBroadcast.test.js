const test = require("node:test");
const assert = require("node:assert/strict");

// Fake the collaborators via require.cache so no credentials/network are needed.
const sms = [];
const notified = [];
const pushed = [];
let smsFails = false;
let candidateDocs = [];
let settings = { demoMode: false, demoRecipientUid: null };

const fake = (path, exports) => {
    require.cache[require.resolve(path)] = { id: path, filename: path, loaded: true, exports };
};
fake("../src/config/firebase", {
    admin: {},
    FieldValue: {},
    db: {
        collection: (name) =>
            name === "users"
                ? { where: () => ({ where: () => ({ get: async () => ({ docs: candidateDocs.map((c) => ({ id: c.uid, data: () => ({ donorStatus: c.donorStatus, profile: { mobileNumber: c.mobileNumber } }) })) }) }) }) }
                : {},
    },
});
fake("../src/helpers/firestoreBatch", {
    batchFetchDocs: async () =>
        Object.fromEntries(candidateDocs.map((c) => [c.uid, { bloodType: c.bloodType, lastDonationDate: c.lastDonationDate }])),
});
fake("../src/services/systemSettingsService", { getSystemSettings: async () => settings });
fake("../src/services/smsService", {
    normalizePhNumber: require("../src/services/smsService").normalizePhNumber,
    sendSms: async (n, m) => {
        if (smsFails) throw new Error("boom");
        sms.push([n, m]);
        return { ok: true };
    },
});
fake("../src/services/notificationService", {
    notifyUser: async (uid, n) => { notified.push([uid, n]); },
    sendPushToUid: async (uid, n) => { pushed.push([uid, n]); },
});

const { selectAudience, announceNewEvent } = require("../src/services/eventBroadcastService");

const now = new Date("2026-11-28T00:00:00Z");
const ok = (uid, extra = {}) => ({
    uid, donorStatus: "verified", mobileNumber: "09171234567",
    bloodType: "O+", lastDonationDate: null, ...extra,
});
const uids = (r) => r.map((x) => x.uid);
const open = { demoMode: false, demoRecipientUid: null };

test("non-verified, recent donors, no-phone are excluded", () => {
    const r = selectAudience({ kind: "drive", settings: open, now, candidates: [
        ok("a"), ok("b", { donorStatus: "pending" }),
        ok("c", { lastDonationDate: "2026-10-15" }),
        ok("d", { mobileNumber: "" }), ok("e", { mobileNumber: "12345" }),
        ok("f", { lastDonationDate: "2026-01-01" }),
    ] });
    assert.deepEqual(uids(r), ["a", "f"]);
    assert.equal(r[0].mobileNumber, "639171234567");
});

test("blood mismatch excludes for requests only", () => {
    const candidates = [ok("a"), ok("b", { bloodType: "A+" })];
    assert.deepEqual(uids(selectAudience({ kind: "request", neededBloodType: "O+", candidates, settings: open, now })), ["a"]);
    assert.deepEqual(uids(selectAudience({ kind: "drive", neededBloodType: "O+", candidates, settings: open, now })), ["a", "b"]);
});

test("demo mode filters to the recipient only when otherwise eligible", () => {
    const candidates = [ok("a"), ok("b"), ok("c", { donorStatus: "pending" })];
    const demo = (uid) => ({ demoMode: true, demoRecipientUid: uid });
    assert.deepEqual(uids(selectAudience({ kind: "drive", candidates, settings: demo("b"), now })), ["b"]);
    assert.deepEqual(selectAudience({ kind: "drive", candidates, settings: demo("c"), now }), []);
    assert.deepEqual(selectAudience({ kind: "drive", candidates, settings: demo(null), now }), []);
    assert.deepEqual(selectAudience({ kind: "drive", candidates, settings: { demoMode: true }, now }), []);
});

const event = { driveDate: "2026-12-05", startTime: "09:00", endTime: "12:00", venue: "City Hall", municipality: "Naga" };

test("announceNewEvent in demo mode reaches only the recipient", async () => {
    sms.length = notified.length = pushed.length = 0;
    candidateDocs = [ok("a"), ok("b")];
    settings = { demoMode: true, demoRecipientUid: "b" };
    await announceNewEvent("drive", "d1", event);
    assert.equal(sms.length, 1);
    assert.equal(sms[0][1], "Vella: New blood drive on 2026-12-05, 09:00-12:00 at City Hall, Naga. Open the app to join.");
    assert.deepEqual(notified.map((n) => n[0]), ["b"]);
    assert.equal(notified[0][1].type, "drive_created");
    assert.deepEqual(notified[0][1].refs, { driveId: "d1" });
});

test("announceNewEvent never throws and keeps looping when SMS fails", async () => {
    sms.length = notified.length = pushed.length = 0;
    smsFails = true;
    candidateDocs = [ok("a"), ok("b")];
    settings = open;
    await announceNewEvent("request", "r1", { ...event, requestDate: "2026-12-05", bloodTypeNeeded: "O+" });
    smsFails = false;
    assert.deepEqual(notified.map((n) => n[0]), ["a", "b"]);
    assert.equal(notified[0][1].type, "request_created");
});
