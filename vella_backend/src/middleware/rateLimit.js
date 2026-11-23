const { errorResponse } = require("../helpers/response");

// Fixed-window limiter per client IP.
// shortcut: counts live in this process's memory, so they reset on restart and
// aren't shared across instances; move to a shared store (e.g. Redis) if the
// backend ever runs more than one instance.
const rateLimit = ({ windowMs, max }) => {
    const hits = new Map();

    const sweep = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits) {
            if (entry.resetAt <= now) hits.delete(key);
        }
    }, windowMs);
    sweep.unref();

    return (req, res, next) => {
        const now = Date.now();
        const key = req.ip;
        let entry = hits.get(key);

        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }

        entry.count += 1;

        if (entry.count > max) {
            res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
            return errorResponse(
                res,
                429,
                "Too many requests. Please try again later."
            );
        }

        next();
    };
};

module.exports = rateLimit;
