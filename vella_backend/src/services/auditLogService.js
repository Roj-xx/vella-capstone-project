// Read side of the access log (see middleware/auditLog.js), for the
// system admin's Activity Log page.

const { db } = require("../config/firebase");
const { batchFetchDocs } = require("../helpers/firestoreBatch");
const { buildFullName } = require("../helpers/nameHelpers");

const PAGE_SIZE = 50;

// Newest first. `before` is the `at` of the last entry already shown.
const listAuditLogs = async ({ before } = {}) => {
    let query = db.collection("auditLogs").orderBy("at", "desc");
    if (before) {
        const cursor = new Date(before);
        if (Number.isNaN(cursor.getTime())) {
            throw Object.assign(new Error("Invalid cursor."), { status: 400 });
        }
        query = query.startAfter(cursor);
    }
    const snapshot = await query.limit(PAGE_SIZE).get();
    const entries = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        at: doc.data().at?.toDate?.().toISOString() ?? null,
    }));

    const users = await batchFetchDocs("users", [...new Set(entries.map((e) => e.uid))]);
    return {
        entries: entries.map((entry) => ({
            id: entry.id,
            at: entry.at,
            uid: entry.uid,
            name: buildFullName(users[entry.uid]?.profile) || null,
            email: users[entry.uid]?.email ?? null,
            role: entry.role,
            method: entry.method,
            path: entry.path,
            status: entry.status,
            ip: entry.ip,
        })),
        nextBefore: snapshot.size === PAGE_SIZE ? entries[entries.length - 1].at : null,
    };
};

module.exports = { listAuditLogs };
