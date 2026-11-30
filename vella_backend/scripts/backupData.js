/* eslint-disable no-console */
// Saves a read-only copy of every top-level Firestore collection (donors,
// users, drives, blood requests, donation records, rewards, ID counters, ...)
// to one JSON file. Run it before bulk changes such as a donor import, and on
// a regular schedule (see vella_backend/BACKUP_AND_RECOVERY.md).
//
// Run from vella_backend/:
//   node -r dotenv/config scripts/backupData.js
//
// The file contains personal data: it is git-ignored. Keep it private.
// Not included: Firebase Auth accounts and Cloudinary images (see the guide)
// and subcollections such as each user's notifications.

const fs = require("fs");
const path = require("path");
const { db } = require("../src/config/firebase");
const { encodeDocument } = require("../src/helpers/backupFormat");

async function run() {
    const takenAt = new Date().toISOString();
    const collections = {};
    let documents = 0;

    for (const reference of await db.listCollections()) {
        const snapshot = await reference.get();
        collections[reference.id] = snapshot.docs.map((doc) => encodeDocument(doc.id, doc.data()));
        documents += snapshot.size;
        console.log(`${reference.id}: ${snapshot.size}`);
    }

    const dir = path.join(__dirname, "..", "backups");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `backup-${takenAt.replace(/[:.]/g, "-")}.json`);
    fs.writeFileSync(file, JSON.stringify({ takenAt, collections }, null, 2));

    console.log(`Saved ${documents} documents in ${Object.keys(collections).length} collections.`);
    console.log(file);
}

run()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Backup failed:", error);
        process.exit(1);
    });
