const SEMAPHORE_URL = "https://api.semaphore.co/api/v4/messages";

// Returns 639xxxxxxxxx, or null when the input is not a PH mobile number.
function normalizePhNumber(raw) {
    const digits = String(raw ?? "").replace(/[\s-]/g, "");
    const m = /^(?:\+?63|0)?(9\d{9})$/.exec(digits);
    return m ? `63${m[1]}` : null;
}

const mask = (n) => `***${String(n).slice(-3)}`;

// Never throws; failures return { ok: false } and log only a redacted reason.
// ok:true means accepted by the API (HTTP 2xx), not delivered.
async function sendSms(number, message, { fetchImpl = fetch } = {}) {
    if (typeof message !== "string" || !message.trim()) return { ok: false };
    const apiKey = process.env.SEMAPHORE_API_KEY;
    const to = normalizePhNumber(number);
    if (!apiKey || !to) return { ok: false };

    const body = new URLSearchParams({ apikey: apiKey, number: to, message });
    if (process.env.SEMAPHORE_SENDER_NAME) body.set("sendername", process.env.SEMAPHORE_SENDER_NAME);

    try {
        const res = await fetchImpl(SEMAPHORE_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: body.toString(),
            signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) {
            console.error(`sms send failed to ${mask(to)}: HTTP ${res.status}`);
            return { ok: false };
        }
        return { ok: true };
    } catch (error) {
        console.error(`sms send failed to ${mask(to)}: ${error?.name || "error"}`);
        return { ok: false };
    }
}

module.exports = { normalizePhNumber, sendSms };
