# VELLA – Backup and Recovery

Covers the SRS data-management requirement: regular backups and a way to recover donor and system records.

## What is saved

`scripts/backupData.js` writes **every top-level Firestore collection** (donors, users, donation drives and records, participants, blood requests, rewards, feedback, ID counters, audit logs, report snapshots, and so on) to one JSON file in `vella_backend/backups/`. The file is git-ignored because it contains personal data.

Not included, so back them up separately:

| Data | How |
|---|---|
| Firebase Auth accounts (emails, password hashes) | `npx firebase-tools auth:export auth-users.json --format=json --project <project-id>` (needs `firebase login`) |
| Cloudinary images (drive banners, profile photos) | Cloudinary keeps them; use its backup option if you need a second copy |
| Subcollections (each user's in-app notifications) | Not needed to recover donors; they are rebuilt as new notifications arrive |

## Take a backup

From `vella_backend/`:

```powershell
node -r dotenv/config scripts/backupData.js
```

It prints the document count per collection and the file path. Take one:
- **before every donor import** and before any bulk change,
- **weekly** during normal operation (put a reminder in your calendar), and
- **before the defense and before each release**.

Keep at least the last 4 backups. Store copies somewhere private and encrypted (not in git, not in a shared chat): they contain donors' personal information.

## Automatic backups (recommended in addition)

If the Firebase project is on a billing plan that allows it, turn on Firestore's own scheduled backups so they happen without anyone remembering:

```powershell
gcloud firestore backups schedules create --database="(default)" --recurrence=daily --retention=14w
```

(Firebase console: Firestore → Disaster recovery → Backup schedules.) A scheduled backup can be restored into a new database from the same screen. If your plan does not allow it, use the weekly script above.

## Recover

`scripts/restoreData.js` compares a backup with the live database and only writes when you tell it to. It never deletes anything.

1. **Look first (dry run).** It lists, per collection, how many documents are missing now and how many are different now:
   ```powershell
   node -r dotenv/config scripts/restoreData.js backups/backup-<time>.json
   ```
2. **Bring back deleted records only** (safest; existing documents are not touched):
   ```powershell
   node -r dotenv/config scripts/restoreData.js backups/backup-<time>.json --missing-only --apply
   ```
3. **Roll back changed records too** (replaces documents that differ with their backed-up version; use only when you want that):
   ```powershell
   node -r dotenv/config scripts/restoreData.js backups/backup-<time>.json --overwrite --apply
   ```
4. Limit it to some collections with `--collections=donors,users`.

Typical cases:
- **A donor record was deleted by mistake:** dry run, then `--missing-only --apply --collections=users,donors`.
- **A bad import:** use *Import donors → Import history → Undo* first. Use a restore only if that is not enough.
- **Counters look wrong (duplicate or skipped IDs):** restore the `system` collection with `--overwrite --collections=system`.

After a restore, open Manage Donors and a recent report to check the numbers, and have a donor sign in on the app.

## Check that restores work

Once, before the defense: take a backup, run the dry run, and confirm every collection reports `0 missing now, 0 different now`. This was done on 2026-11-30: all 520 documents matched. For a full test of `--apply`, restore into a separate test Firebase project, never the live one.

## Notes

- A backup is a snapshot: records created after it are not in it, and a restore never removes them.
- The ID counters (`system` collection) are part of the backup, so restored donors keep their IDs and new IDs continue correctly.
