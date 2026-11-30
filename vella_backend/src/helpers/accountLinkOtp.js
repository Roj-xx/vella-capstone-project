// Stateless one-time codes for claiming a staff-made donor record. The code is
// derived from the record id, a 10-minute window and a server secret, so
// nothing is stored. A code is valid for the window it was made in and the
// next one (up to 20 minutes). Pure: no database.

const crypto = require("crypto");

const WINDOW_MS = 10 * 60 * 1000;

const codeFor = (secret, uid, window) => {
    const digest = crypto.createHmac("sha256", secret).update(`${uid}:${window}`).digest();
    return String(digest.readUInt32BE(0) % 1000000).padStart(6, "0");
};

const requireSecret = (secret) => {
    if (!secret) throw new Error("Verification codes are not available right now.");
    return secret;
};

const makeOtp = (uid, now = Date.now(), secret = process.env.OTP_SECRET) =>
    codeFor(requireSecret(secret), uid, Math.floor(now / WINDOW_MS));

const verifyOtp = (uid, input, now = Date.now(), secret = process.env.OTP_SECRET) => {
    requireSecret(secret);
    const given = Buffer.from(String(input ?? "").trim());
    const window = Math.floor(now / WINDOW_MS);
    return [window, window - 1].some((w) => {
        const expected = Buffer.from(codeFor(secret, uid, w));
        return given.length === expected.length && crypto.timingSafeEqual(given, expected);
    });
};

module.exports = { WINDOW_MS, makeOtp, verifyOtp };
