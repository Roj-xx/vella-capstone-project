/* eslint-disable no-console */
// Saves a read-only copy of every donor account, donor profile, donation
// record and the ID counters to a JSON file. Take one before a bulk import.
//
// Run from vella_backend/:
//   node -r dotenv/config scripts/exportDonorsBackup.js
//
// The file contains personal data: it is git-ignored, keep it private.

const fs = require("fs");
const path = require("path");
const { db } = require("../src/config/firebase");

const dump = async (query) => {
    const snapshot = await query.get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

async function run() {
    const backup = {
        takenAt: new Date().toISOString(),
        users: await dump(db.collection("users").where("role", "==", "mobile_user")),
        donors: await dump(db.collection("donors")),
        donationRecords: await dump(db.collection("donationRecords")),
        counters: await dump(db.collection("system")),
    };

    const dir = path.join(__dirname, "..", "backups");
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `donors-${backup.takenAt.replace(/[:.]/g, "-")}.json`);
    fs.writeFileSync(file, JSON.stringify(backup, null, 2));

    console.log(
        `Saved ${backup.users.length} users, ${backup.donors.length} donors, ` +
            `${backup.donationRecords.length} donation records, ${backup.counters.length} counters.`
    );
    console.log(file);
}

run()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Backup failed:", error);
        process.exit(1);
    });
