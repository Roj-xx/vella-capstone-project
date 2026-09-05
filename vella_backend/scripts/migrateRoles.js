/* eslint-disable no-console */
// Migrates legacy role values in Firestore to the new 3-role system.
//
//   user   -> mobile_user
//   admin  -> system_user
//
// Run manually from vella_backend/:
//   node scripts/migrateRoles.js
//
// Idempotent: roles already using the new values are left untouched.

const { db } = require("../src/config/firebase");

const LEGACY_TO_NEW = {
    user: "mobile_user",
    admin: "system_user",
};

async function migrate() {
    const snapshot = await db.collection("users").get();

    let updated = 0;
    let skipped = 0;

    const writes = [];

    snapshot.forEach((doc) => {
        const data = doc.data() || {};
        const current = data.role || "user";
        const next = LEGACY_TO_NEW[current];

        if (next && next !== current) {
            writes.push(
                db
                    .collection("users")
                    .doc(doc.id)
                    .update({ role: next })
            );
            updated += 1;
            console.log(`[migrate] ${doc.id}: "${current}" -> "${next}"`);
        } else {
            skipped += 1;
        }
    });

    await Promise.all(writes);

    console.log(`\nDone. Updated: ${updated}, untouched: ${skipped}.`);
}

migrate()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Migration failed:", error);
        process.exit(1);
    });