// Access log (SRS Security: log access to sensitive data). Records every
// change made by a signed-in user and every read of donor or health data,
// after the response is sent. Never blocks or fails a request.


// Reads of these paths expose donor, health or participant data.
const SENSITIVE_READ = [
    /^\/api\/v1\/donor-applications/,
    /^\/api\/v1\/donors\//,
    /^\/api\/v1\/donation-records/,
    /^\/api\/v1\/(donation-drives|blood-requests)\/[^/]+\/(participants|donation-records)/,
    /^\/api\/v1\/rewards\/donors/,
    /^\/api\/v1\/system-admin/,
];

const shouldLog = (method, path) =>
    method !== "GET" ? method !== "OPTIONS" : SENSITIVE_READ.some((re) => re.test(path));

const auditLog = (req, res, next) => {
    const path = req.originalUrl.split("?")[0];
    if (!shouldLog(req.method, path)) return next();

    res.on("finish", () => {
        // req.user / req.account are set by firebaseAuth on the route.
        if (!req.user?.uid) return;
        // Loaded lazily so the path rules can be unit-tested without Firebase.
        const { db, FieldValue } = require("../config/firebase");
        db.collection("auditLogs")
            .add({
                uid: req.user.uid,
                role: req.account?.role ?? null,
                method: req.method,
                path,
                status: res.statusCode,
                ip: req.ip ?? null,
                at: FieldValue.serverTimestamp(),
            })
            .catch((error) => console.error("audit log write failed", error));
    });
    next();
};

module.exports = auditLog;
module.exports.shouldLog = shouldLog;
