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
                ? { where: () => ({ get: async () => ({ docs: candidateDocs.map((c) => ({ id: c.uid, data: () => ({ donorStatus: c.donorStatus, registrationType: c.registrationType, importBatchId: c.importBatchId, profile: { mobileNumber: c.mobileNumber } }) })) }) }) }
                : name === "driveParticipants"
                ? { where: () => ({ get: async () => ({ docs: ["a", "b"].map((u) => ({ data: () => ({ donorUid: u, attendanceStatus: "joined" }) })) }) }) }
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

const { selectAudience, announceNewEvent, applyDemoFilter } = require("../src/services/eventBroadcastService");

const now = new Date("2026-11-28T00:00:00Z");
const ok = (uid, extra = {}) => ({
    uid, donorStatus: "verified", mobileNumber: "09171234567",
    bloodType: "O+", lastDonationDate: null, ...extra,
});
const uids = (r) => r.map((x) => x.uid);
const open = { demoMode: false, demoRecipientUid: null };

test("non-verified and recent donors are excluded", () => {
    const r = selectAudience({ kind: "drive", settings: open, now, candidates: [
        ok("a"), ok("b", { donorStatus: "pending" }),
        ok("c", { lastDonationDate: "2026-10-15" }),
        ok("f", { lastDonationDate: "2026-01-01" }),
    ] });
    assert.deepEqual(uids(r), ["a", "f"]);
    assert.equal(r[0].mobileNumber, "639171234567");
});

test("donors without a usable phone are kept with mobileNumber null", () => {
    const r = selectAudience({ kind: "drive", settings: open, now, candidates: [
        ok("d", { mobileNumber: "" }), ok("e", { mobileNumber: "12345" }), ok("f", { mobileNumber: undefined }),
    ] });
    assert.deepEqual(r, [
        { uid: "d", mobileNumber: null }, { uid: "e", mobileNumber: null }, { uid: "f", mobileNumber: null },
    ]);
});

test("applyDemoFilter: demo+uid, demo+null, demo off", () => {
    assert.deepEqual(applyDemoFilter(["a", "b"], { demoMode: true, demoRecipientUid: "b" }), ["b"]);
    assert.deepEqual(applyDemoFilter(["a", "b"], { demoMode: true, demoRecipientUid: null }), []);
    assert.deepEqual(applyDemoFilter(["a", "b"], { demoMode: false, demoRecipientUid: "b" }), ["a", "b"]);
});

test("event fan-outs in activityNotifications honour demo mode", async () => {
    notified.length = 0;
    const { notifyDrive } = require("../src/services/activityNotifications");
    const flush = () => new Promise((r) => setTimeout(r, 20));
    settings = { demoMode: true, demoRecipientUid: "a" };
    notifyDrive("cancelled", { driveId: "d1", title: "T", driveDate: "2026-12-05" });
    await flush();
    assert.deepEqual(notified.map((n) => n[0]), ["a"]);
    notified.length = 0;
    settings = open;
    notifyDrive("cancelled", { driveId: "d1", title: "T", driveDate: "2026-12-05" });
    await flush();
    assert.deepEqual(notified.map((n) => n[0]).sort(), ["a", "b"]);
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
    assert.equal(sms[0][1], "VELLA: New blood drive on 2026-12-05, 09:00-12:00 at City Hall, Naga. Open the app to join.");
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

test("announceNewEvent sends in-app but no SMS to a donor without a phone", async () => {
    sms.length = notified.length = 0;
    candidateDocs = [ok("a", { mobileNumber: "" })];
    settings = open;
    await announceNewEvent("drive", "d2", event);
    assert.equal(sms.length, 0);
    assert.deepEqual(notified.map((n) => n[0]), ["a"]);
});

test("drive: unverified user gets in-app but no SMS; request stays eligible-only", async () => {
    sms.length = notified.length = 0;
    candidateDocs = [ok("a"), ok("p", { donorStatus: "pending" }), ok("n", { donorStatus: undefined })];
    settings = open;
    await announceNewEvent("drive", "d3", event);
    assert.deepEqual(notified.map((n) => n[0]), ["a", "p", "n"]);
    assert.deepEqual(sms.map((s) => s[0]), ["639171234567"]);

    sms.length = notified.length = 0;
    await announceNewEvent("request", "r3", { ...event, requestDate: "2026-12-05", bloodTypeNeeded: "O+" });
    assert.deepEqual(notified.map((n) => n[0]), ["a"]);
    assert.equal(sms.length, 1);
});

test("drive in demo mode limits both channels to the recipient", async () => {
    sms.length = notified.length = 0;
    candidateDocs = [ok("a"), ok("p", { donorStatus: "pending" })];
    settings = { demoMode: true, demoRecipientUid: "p" };
    await announceNewEvent("drive", "d4", event);
    assert.deepEqual(notified.map((n) => n[0]), ["p"]);
    assert.equal(sms.length, 0); // recipient is unverified, so no SMS
    sms.length = notified.length = 0;
    settings = { demoMode: true, demoRecipientUid: "a" };
    await announceNewEvent("drive", "d4", event);
    assert.deepEqual(notified.map((n) => n[0]), ["a"]);
    assert.equal(sms.length, 1);
    settings = open;
});

test("SMS text has no undefined or trailing dash when endTime is blank", async () => {
    sms.length = notified.length = 0;
    candidateDocs = [ok("a")];
    settings = open;
    await announceNewEvent("drive", "d5", { ...event, endTime: " " });
    assert.equal(sms[0][1], "VELLA: New blood drive on 2026-12-05, 09:00 at City Hall, Naga. Open the app to join.");
    sms.length = 0;
    await announceNewEvent("drive", "d5", { ...event, startTime: undefined, endTime: undefined });
    assert.equal(sms[0][1], "VELLA: New blood drive on 2026-12-05 at City Hall, Naga. Open the app to join.");
});

test("imported donors who haven't linked get the in-app alert but no SMS", async () => {
    sms.length = notified.length = pushed.length = 0;
    smsFails = false;
    candidateDocs = [
        ok("app-user"),
        ok("imported", { registrationType: "imported", importBatchId: "batch-0001" }),
        ok("linked", { registrationType: "linked", importBatchId: "batch-0001" }),
        ok("hand-added", { registrationType: "manual" }),
    ];
    settings = open;
    await announceNewEvent("drive", "d1", event);
    assert.equal(sms.length, 3); // everyone except the unlinked import
    assert.equal(new Set(sms.map((s) => s[0])).size, 1); // all texted the same fake number: 3 recipients, 0 for the import
    assert.deepEqual(notified.map((n) => n[0]).sort(), ["app-user", "hand-added", "imported", "linked"]);
});
