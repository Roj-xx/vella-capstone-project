const test = require("node:test");
const assert = require("node:assert/strict");

const { normalizePhNumber, sendSms } = require("../src/services/smsService");

test("normalizePhNumber accepts PH mobile formats", () => {
    for (const raw of ["09171234567", "9171234567", "+639171234567", "639171234567", "0917 123-4567", "+63 917 123 4567"]) {
        assert.equal(normalizePhNumber(raw), "639171234567", raw);
    }
});

test("normalizePhNumber rejects everything else", () => {
    for (const raw of ["", null, undefined, "0817123456", "0917123456", "091712345678", "+1 555 123 4567", "abc", "0217123456"]) {
        assert.equal(normalizePhNumber(raw), null, String(raw));
    }
});

function withEnv(t, vars) {
    const saved = {};
    for (const k of Object.keys(vars)) {
        saved[k] = process.env[k];
        if (vars[k] === undefined) delete process.env[k];
        else process.env[k] = vars[k];
    }
    t.after(() => {
        for (const k of Object.keys(saved)) {
            if (saved[k] === undefined) delete process.env[k];
            else process.env[k] = saved[k];
        }
    });
}

test("sendSms posts form fields to Semaphore", async (t) => {
    withEnv(t, { SEMAPHORE_API_KEY: "secret-key", SEMAPHORE_SENDER_NAME: "VELLA" });
    let call;
    const fetchImpl = async (url, opts) => {
        call = { url, opts };
        return { ok: true, status: 200 };
    };
    const res = await sendSms("09171234567", "hello", { fetchImpl });
    assert.deepEqual(res, { ok: true });
    assert.equal(call.url, "https://api.semaphore.co/api/v4/messages");
    assert.equal(call.opts.method, "POST");
    const body = new URLSearchParams(call.opts.body);
    assert.equal(body.get("apikey"), "secret-key");
    assert.equal(body.get("number"), "639171234567");
    assert.equal(body.get("message"), "hello");
    assert.equal(body.get("sendername"), "VELLA");
});

test("sendSms omits sendername when unset", async (t) => {
    withEnv(t, { SEMAPHORE_API_KEY: "k", SEMAPHORE_SENDER_NAME: undefined });
    let body;
    await sendSms("09171234567", "hi", { fetchImpl: async (u, o) => ((body = new URLSearchParams(o.body)), { ok: true }) });
    assert.equal(body.has("sendername"), false);
});

test("sendSms HTTP 500, network error, bad number: ok:false, no throw, redacted logs", async (t) => {
    withEnv(t, { SEMAPHORE_API_KEY: "secret-key" });
    const logs = [];
    for (const m of ["error", "warn", "log"]) t.mock.method(console, m, (...a) => logs.push(a.join(" ")));

    assert.deepEqual(await sendSms("09171234567", "x", { fetchImpl: async () => ({ ok: false, status: 500 }) }), { ok: false });
    assert.deepEqual(await sendSms("09171234567", "x", { fetchImpl: async () => { throw new Error("boom secret-key"); } }), { ok: false });
    let called = false;
    assert.deepEqual(await sendSms("12345", "x", { fetchImpl: async () => { called = true; return { ok: true }; } }), { ok: false });
    assert.equal(called, false);

    const all = logs.join("\n");
    assert.ok(!all.includes("secret-key"));
    assert.ok(!all.includes("09171234567") && !all.includes("639171234567"));
});

test("sendSms without API key makes no fetch call", async (t) => {
    withEnv(t, { SEMAPHORE_API_KEY: undefined });
    let called = false;
    const res = await sendSms("09171234567", "x", { fetchImpl: async () => { called = true; return { ok: true }; } });
    assert.deepEqual(res, { ok: false });
    assert.equal(called, false);
});

test("sendSms passes an abort signal and survives a timeout", async (t) => {
    withEnv(t, { SEMAPHORE_API_KEY: "secret-key" });
    const logs = [];
    t.mock.method(console, "error", (...a) => logs.push(a.join(" ")));
    let signal;
    const fetchImpl = async (url, opts) => {
        signal = opts.signal;
        const err = new Error("The operation was aborted due to timeout secret-key");
        err.name = "TimeoutError";
        throw err;
    };
    assert.deepEqual(await sendSms("09171234567", "x", { fetchImpl }), { ok: false });
    assert.ok(signal instanceof AbortSignal);
    const all = logs.join("\n");
    assert.ok(!all.includes("secret-key") && !all.includes("09171234567") && !all.includes("639171234567"));
});

test("sendSms rejects empty or non-string messages without fetching", async (t) => {
    withEnv(t, { SEMAPHORE_API_KEY: "k" });
    let called = false;
    const fetchImpl = async () => { called = true; return { ok: true }; };
    for (const m of ["", "   ", null, undefined, 5]) {
        assert.deepEqual(await sendSms("09171234567", m, { fetchImpl }), { ok: false });
    }
    assert.equal(called, false);
});
