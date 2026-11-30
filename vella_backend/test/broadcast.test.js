const test = require("node:test");
const assert = require("node:assert/strict");

const sent = [];
const fake = (path, exports) => {
    require.cache[require.resolve(path)] = { id: path, filename: path, loaded: true, exports };
};
fake("../src/config/firebase", { admin: {}, db: {}, FieldValue: {} });
fake("../src/services/notificationService", {
    notifyAllMobileUsers: async (payload) => { sent.push(payload); },
});
fake("../src/services/staffAlerts", { checkStaffAlertsSafe: () => {} });

const { broadcastHandler } = require("../src/controllers/notificationController");
const systemAdminAnyAuth = require("../src/middleware/systemAdminAnyAuth");

const call = async (body) => {
    const res = { status(code) { this.code = code; return this; }, json(payload) { this.body = payload; return this; } };
    await broadcastHandler({ body }, res);
    return res;
};

test("broadcast rejects empty, oversized and non-https input without sending", async () => {
    sent.length = 0;
    assert.equal((await call({ title: " ", message: "x" })).code, 400);
    assert.equal((await call({ title: "x", message: "" })).code, 400);
    assert.equal((await call({ title: "t".repeat(101), message: "x" })).code, 400);
    assert.equal((await call({ title: "x", message: "m".repeat(501) })).code, 400);
    assert.equal((await call({ title: "x", message: "m", url: "http://example.com" })).code, 400);
    assert.equal(sent.length, 0);
});

test("broadcast sends an announcement to every mobile user", async () => {
    sent.length = 0;
    const res = await call({ title: "  Blood drive tomorrow ", message: " Join us! ", url: "https://vella.example/drive" });
    assert.equal(res.code, 201);
    assert.deepEqual(sent, [{
        type: "announcement",
        title: "Blood drive tomorrow",
        message: "Join us!",
        refs: { url: "https://vella.example/drive" },
    }]);
    await call({ title: "No link", message: "ok" });
    assert.deepEqual(sent[1].refs, { url: "" });
});

test("portal staff and system admins may broadcast; mobile users may not", () => {
    const run = (role) => {
        let allowed = false;
        const res = { status() { return this; }, json() { return this; } };
        systemAdminAnyAuth({ account: { role } }, res, () => { allowed = true; });
        return allowed;
    };
    assert.equal(run("system_user"), true);
    assert.equal(run("system_admin"), true);
    assert.equal(run("mobile_user"), false);
});
