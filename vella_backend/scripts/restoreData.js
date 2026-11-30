/* eslint-disable no-console */
// Restores documents from a backup made by backupData.js.
//
// Run from vella_backend/ (a dry run by default: it only reports what would
// change). Choose exactly one mode to apply:
//
//   node -r dotenv/config scripts/restoreData.js backups/backup-<time>.json
//   node -r dotenv/config scripts/restoreData.js <file> --missing-only --apply
//   node -r dotenv/config scripts/restoreData.js <file> --overwrite --apply
//
//   --missing-only  recreate documents that no longer exist; never touches existing ones
//   --overwrite     also replace documents that exist but differ (rolls them back)
//   --collections=donors,users   limit to some collections
//
// Documents created after the backup are never deleted. Try a restore on a
// test Firebase project first.

const fs = require("fs");
const { db } = require("../src/config/firebase");
const { decodeDocument, encodeValue } = require("../src/helpers/backupFormat");

const args = process.argv.slice(2);
const file = args.find((value) => !value.startsWith("--"));
const apply = args.includes("--apply");
const overwrite = args.includes("--overwrite");
const missingOnly = args.includes("--missing-only");
const only = (args.find((value) => value.startsWith("--collections=")) || "").split("=")[1];

async function run() {
    if (!file || !fs.existsSync(file)) {
        console.log("Give the path of a backup file. See the header of this script.");
        return;
    }
    if (apply && overwrite === missingOnly) {
        console.log("With --apply choose exactly one of --missing-only or --overwrite.");
        return;
    }

    const backup = JSON.parse(fs.readFileSync(file, "utf8"));
    const wanted = only ? only.split(",") : Object.keys(backup.collections);
    console.log(`Backup taken ${backup.takenAt}. ${apply ? "Applying" : "Dry run"}${apply ? (overwrite ? " (overwrite)" : " (missing only)") : ""}.`);

    for (const name of wanted) {
        const entries = (backup.collections[name] || []).map(decodeDocument);
        const refs = entries.map((entry) => db.collection(name).doc(entry.id));
        const live = refs.length ? await db.getAll(...refs) : [];

        const missing = [];
        const changed = [];
        entries.forEach((entry, i) => {
            if (!live[i].exists) missing.push(entry);
            else if (JSON.stringify(encodeValue(live[i].data())) !== JSON.stringify(encodeValue(entry.data))) {
                changed.push(entry);
            }
        });
        console.log(`${name}: ${entries.length} in backup, ${missing.length} missing now, ${changed.length} different now.`);

        if (!apply) continue;
        const toWrite = overwrite ? [...missing, ...changed] : missing;
        for (let i = 0; i < toWrite.length; i += 400) {
            const batch = db.batch();
            toWrite.slice(i, i + 400).forEach((entry) => batch.set(db.collection(name).doc(entry.id), entry.data));
            await batch.commit();
        }
        console.log(`  restored ${toWrite.length}.`);
    }
    if (!apply) console.log("Dry run only. Add --missing-only or --overwrite together with --apply to restore.");
}

run()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Restore failed:", error);
        process.exit(1);
    });
