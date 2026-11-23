const test = require("node:test");
const assert = require("node:assert/strict");

const { getPasswordError } = require("../src/helpers/passwordPolicy");
const { getTextFieldError } = require("../src/helpers/fieldChecks");
const {
    isWithinDonationInterval,
    bloodTypeMatches,
} = require("../src/helpers/eligibility");
const rateLimit = require("../src/middleware/rateLimit");

test("password policy matches the mobile registration rules", () => {
    assert.equal(getPasswordError("Abcdef1!"), null);
    assert.ok(getPasswordError("short1!"));
    assert.ok(getPasswordError("abcdefg1!"));
    assert.ok(getPasswordError("ABCDEFG1!"));
    assert.ok(getPasswordError("Abcdefgh!"));
    assert.ok(getPasswordError("Abcdefg12"));
    assert.ok(getPasswordError(12345678));
});

test("text fields must be strings within limits", () => {
    assert.equal(getTextFieldError({ firstName: "Juan", middleName: null }), null);
    assert.ok(getTextFieldError({ firstName: { $gt: "" } }));
    assert.ok(getTextFieldError({ lastName: "x".repeat(101) }));
});

test("donation interval: 3 months, by Philippine date", () => {
    const now = new Date("2026-04-05T00:30:00Z"); // Apr 5, 08:30 in Manila
    assert.equal(isWithinDonationInterval("2026-01-05", now), false);
    assert.equal(isWithinDonationInterval("2026-01-06", now), true);
    assert.equal(isWithinDonationInterval("01/06/2026", now), true);
    assert.equal(isWithinDonationInterval(null, now), false);
});

test("blood requests need an exact blood type match", () => {
    assert.equal(bloodTypeMatches("B+", "b+"), true);
    assert.equal(bloodTypeMatches("O-", "A+"), false);
    assert.equal(bloodTypeMatches(null, "A+"), false);
});

test("rate limiter blocks after max requests per IP", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 2 });
    const run = (ip) => {
        let status = 200;
        const res = {
            set() {},
            status(code) { status = code; return this; },
            json() { return this; },
        };
        limiter({ ip }, res, () => {});
        return status;
    };
    assert.equal(run("1.1.1.1"), 200);
    assert.equal(run("1.1.1.1"), 200);
    assert.equal(run("1.1.1.1"), 429);
    assert.equal(run("2.2.2.2"), 200);
});
