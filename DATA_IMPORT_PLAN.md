# Data Import (Excel/CSV): Feasibility and Plan

Branch: `feature/data-import`. Status: **proposal, nothing built yet.** Every fact below cites the code it comes from, so it can be checked.

## 1. Short answer

**Yes, it's possible, and most of the parts already exist.**

- The web portal already includes the spreadsheet library SheetJS (`xlsx` 0.20.3, `vella_web_portal/package.json:26`). Today it is used only for exports (`src/lib/exportUtils.js`), but the same library reads `.xlsx`, `.xls` and `.csv`.
- The backend already creates **manual donor records** one at a time: `POST /api/v1/donor-applications/manual`, handled by `createManualDonor` in `vella_backend/src/services/donorApplicationService.js:32-197`. An import is that same action repeated for each row.
- Imported donors can later **claim their record** when they sign up in the app. The existing account linking flow (`/api/v1/account-link/check`, then `/link` or `/google-link`) matches a manual record by name, birthdate and mobile number (`services/accountLinkService.js:151-206`, mobile check at `:192-197`).

**Nothing imports data today.** The repo has no import script and no seed files (`vella_backend/scripts/` has only backfillRewards, migrateAddresses and migrateRoles).

## 2. What "import" would mean, by type of data

| Data | Where it is stored | Difficulty | Recommendation |
|---|---|---|---|
| **Donors** (people) | `users/{ML-YYYY-NNNN}` + `donors/{same id}` | Low. Reuses `createManualDonor` | **Build this** |
| **Past donations** (history) | `donationRecords` | Medium. Every record must point to a drive or request (`donationType` is `drive` or `request`, `referenceId`) | Optional, phase 2 |
| Drives / blood requests | `donationDrives`, `bloodRequests` | High. These have stored counters (`registeredCount`, `attendanceCount`, `successfulDonationCount`) and participant records | Don't build |

## 3. Proposed flow (donors)

1. **Manage Donors → "Import donors" button.** This is a new button, so it needs your approval under the UI rule.
2. Staff download a **template** (`.xlsx`) with fixed column names. They fill it in, or paste their existing sheet into it.
3. Staff upload the file. **The browser reads it** with SheetJS, so the server never parses raw files and no new backend file-upload code is needed.
4. **Preview screen:** a table of every row marked ✅ ready, ⚠️ duplicate or ❌ error, with the reason (for example, "Row 14: birthdate is not a date"). Nothing is saved yet.
5. Staff click **Import N donors**. The rows are sent in chunks (for example, 100 rows per request) to a new endpoint, `POST /api/v1/donor-applications/import`.
6. **The server checks every row again.** The browser can't be trusted, so it applies the same rules as the single-donor form (`validators/donorApplicationValidator.js:16-100`). Then it creates each donor the way `createManualDonor` does.
7. **Result screen:** "48 imported, 2 skipped." Staff can download a file listing the rows that failed.
8. Imported donors appear right away in Manage Donors, the dashboard, analytics donor counts and the website's verified donor count. No other code changes are needed for that.

### Template columns (same fields as the Add Donor form, `AddDonor.jsx:265-290`)

| Column | Required | Accepted values |
|---|---|---|
| First name, Last name | yes | text, up to 100 characters (`helpers/fieldChecks.js:3-16`) |
| Middle name, Suffix | no | text; suffix from the form's list |
| Birthdate | yes, unless Age is given | a date. The existing normalizer reads `YYYY-MM-DD`, `YYYY/MM/DD` and `M/D/YYYY` (`accountLinkService.js:48-65`); **new code** will add Excel date cells |
| Age at donation (+ reference date) | only if no Birthdate | whole number 18-65. The web portal sends the row's last donation date (else the donor's earliest past-donation date) as `ageReferenceDate`. The backend stores the placeholder birthdate `<reference year - age>-01-01` and `profile.dateOfBirthVerified = false`. A real Birthdate always wins and the donor stays verified. See "Unverified birthdates" below |
| Sex | yes | male / female / prefer not to say (`validators/donorApplicationValidator.js:6-10`) |
| Mobile number | yes | `09XXXXXXXXX`, the only format the validator accepts (`donorApplicationValidator.js:12`). The importer will convert `+63…` and `9…` first, using the matcher's normalizer (`accountLinkService.js:29-45`) |
| Region, Province, City/Municipality, Barangay | yes | must match the built-in Philippine address list (`src/assets/data/ph_addresses.json`); case doesn't matter |
| Blood type | yes | A+ A- B+ B- AB+ AB- O+ O-, or "not available", which the importer saves as `not_available` (`constants/enums.js:35-45`) |
| Donor type | yes | first time / occasional / regular (`enums.js:48-52`) |
| Last donation date | no | a date; used to set the next eligible date (+3 months, `helpers/donorHelpers.js:12-22`) |

## 4. Problems found that the import must handle

1. **Birthdate and mobile format mismatch.** `createManualDonor` saves birthdate and mobile exactly as received (`donorApplicationService.js:145-147`). The sign-up matcher, however, standardizes them first (`accountLinkService.js:29-65`, query at `:167-170`). If an import saved `3/5/1990`, the matcher would search for `1990-03-05` and never find that donor. Today all 54 stored users already use `YYYY-MM-DD` and 11-digit mobiles (read-only check, 2026-11-28; 45 app sign-ups, 9 manual), so the problem hasn't happened yet. **The import must save standardized values** (`YYYY-MM-DD`, `09XXXXXXXXX`) and compare standardized values when it checks for duplicates.
2. **Donor ID counters.** IDs `ML-YYYY-NNNN` and `VL-YYYY-NNNN` come from two counters in `system/` and are increased inside a transaction (`donorApplicationService.js:73-119`). The import must use the same counters, or IDs will collide. Reserving a block of IDs per chunk (one transaction per 100 rows) keeps this fast. Firestore allows 500 writes per transaction; 100 rows × 2 documents + 2 counters = 202 fits. Duplicate checks run before the transaction, so their reads don't slow it down.
3. **Duplicates.** The single-donor form treats a donor as a duplicate when mobile, birthdate and name all match (`donorApplicationService.js:44-71`). The import uses the same rule, and also catches duplicate rows inside the same file.
4. **Who can import.** `adminAuth` allows **system users only** (`middleware/adminAuth.js:4`). System admins are not allowed. Decide below.
5. **Spreadsheet traps that would silently break sign-up matching.**
   - **Excel dates** are stored as serial numbers (for example `32937`). The importer converts them by plain arithmetic, with no timezone conversion. Timezone math can shift a birthdate by one day, and then the donor can never claim their record. This gets a test.
   - **Mobile numbers** lose their leading 0 in Excel (`9171234567`) and can show as `9.17E+09` in CSV exports. The importer reads the cell as text or as the full integer, then adds the 0 back. Scientific notation is rejected with a clear error.
6. **Side effects at scale (checked).** Creating a manual donor sends no notifications and doesn't touch rewards (`donorApplicationService.js:32-197`). Eligibility reminders only go to donors whose eligible date passed in the last 7 days (`helpers/alertRules.js:25,30-36`, `services/staffAlerts.js:86-104`). Imported donors who donated about 3 months ago would get one in-app reminder each, exactly as manual donors do today. That's expected behavior, not a flood.
7. **Audit trail.** The audit log records who did it (uid, role), method, path, status and IP, but not the request contents (`middleware/auditLog.js:23-39`). It will show "POST …/import" but not how many rows were imported. Storing an `importBatchId` on each imported record makes every import traceable, and also makes undo possible.

## 5. Phase 2 (optional): past donation history

Possible, with these costs:

- Each donation record needs a drive or request (`donationType` + `referenceId`; `driveParticipantService.js:412-421`). Historical donations would need a new type, such as `"imported"`. Every screen that reads `donationType` would then have to handle it: mobile history, drive records and analytics.
- After an import, each affected donor needs `recomputeDonorLastDonationDate` (`donorHelpers.js:24-55`) and `refreshDonorRewards(uid, {notify: false})` (`rewardsService.js:85-113`). Otherwise eligibility dates and XP would be wrong.
- **Mismatch to decide on:** rewards count every donation not marked "deferred" (`rewardsService.js:35`), but analytics counts only "verified" donations (`analyticsService.js:207-211`). Imported donations should be saved as `bloodStatus: "verified"` so both count them.

## 6. Effort (before the December 3 defense)

| Part | Estimate |
|---|---|
| Backend import endpoint, validation, ID reservation, tests | ~0.5 day |
| Web: template download, file read, preview, import, result | ~1 day |
| Live test with a small file + cleanup | ~0.25 day |
| **Donors only, total** | **~2 days** |
| Phase 2 (donation history) | +1.5–2 days, and it touches mobile and analytics |

## 7. Decisions needed

1. **Scope:** donors only (recommended), or donors and donation history?
2. **Who can import:** system users only, as today's donor endpoints allow, or system admins too?
3. **Duplicates:** skip them and report them (recommended), or update the existing record?
4. **Columns:** a fixed template (recommended, fewer errors), or let staff match their own column names to fields?
5. **Placement:** an "Import donors" button on Manage Donors (recommended)?
6. **Limits:** up to 1,000 rows and 5 MB per file?
7. **Undo:** add "undo this import" (deletes that batch's donors, but only those who haven't claimed their account yet)? Nice to have; +0.5 day.

## 8. Decisions made (2026-11-28)

1. **Scope:** donors **and** their donation history.
2. **Duplicates:** skip and report.
3. **Placement:** an "Import donors" button on Manage Donors (approved UI addition).
4. **Undo:** yes, per import batch. Donors who already claimed their account are never deleted.

## 9. How imported history is shown, with no drives

**What the code does today:**
- Every history entry takes its title and place from the linked drive or request (`services/donationHistoryService.js:47-66`).
- The app labels every non-drive entry "BLOOD REQUEST" (`vella_mobile_application/lib/widgets/History/donation_history_screen.dart:130-137`).
- The web donor panel labels unknown types "Drive Donation" (`ViewDonorApproved.jsx:218-225`).

**Proposal: "Past donation" records, with no fake drives.**
- Each history row becomes one `donationRecords` entry with `donationType: "imported"`, `referenceId: null` and `bloodStatus: "verified"`, so rewards and analytics both count it. It also gets `importBatchId`, plus optional `place` and `note` text taken from the file.
- History API: for imported records, `title` = the file's place or "Past donation", `location` = the place, and status = "Completed".
- App: category label "PAST DONATION" instead of "BLOOD REQUEST". This is a small change in one file; older APKs would show "BLOOD REQUEST" until donors update.
- Web: the donor panel shows "Past donation"; the Dashboard drive/request split ignores imported records (`Dashboard.jsx:802-803`).
- After an import, each affected donor gets `recomputeDonorLastDonationDate`, which sets the eligibility dates, and `refreshDonorRewards(uid, {notify: false})`, which awards XP silently.

**Why not create drives that match the dates:**
- They would be fake events. They would appear in the drives list, drive analytics and activity lists, and change success rates.
- They would need participant records and stored counters (`registeredCount`, `attendanceCount`, `successfulDonationCount`).
- They could set off drive notifications to every user.

### History file format

There are two sheets in the same template:
- **Donors**, as in section 3.
- **Donations**: Donor row reference (the donor's mobile number + birthdate, or a VL donor ID for donors who already exist), Donation date (required), Place (optional), Note (optional).

Donations can be attached to donors who already exist (matched the same way as duplicates) or to donors from the same file.

### Revised effort

About 3.5 days in total: donors ~2, history +1, undo +0.5. The app label change needs the next APK build.

### Unverified birthdates (age-only rows)

Old paper records may have only the donor's age. Such rows are imported with a placeholder birthdate and `profile.dateOfBirthVerified = false`. The field is only ever written as `false` on import; a missing field means verified, so existing donors need no migration.

- **Rows are skipped with a plain reason** when: neither birthdate nor age is given; age is not a whole number from 18 to 65; the reference date is missing, invalid or in the future; or the birth year would be before 1900.
- **Duplicates:** the placeholder year comes from the donation date, not today's date, so re-importing the same file later is reported as "Donor already exists". Two different people with the same name, mobile number and age in one file collapse into one; the skip reason says so.
- **Linking in the app:** a verified record is matched by name + birthdate + mobile number + OTP, as before. An unverified record is matched by mobile number + name (the donor does not know the placeholder); the mobile number on file and the OTP are still required. If more than one unverified record matches, the donor is told to contact the blood bank. Duplicate-account detection never matches a placeholder birthdate. The "record found" response includes `dateOfBirthVerified`.
- **Past donations sheet:** rows find the donor by Donor ID, or mobile + birthdate (verified donors), or mobile + first/last name (unverified donors).
- **Becoming verified:** the server sets `dateOfBirthVerified = true` when a new, valid `dateOfBirth` is saved on a profile by the donor or by an admin edit. The client's `dateOfBirthVerified: true` is accepted only together with a `dateOfBirth` in the same request. Add Donor and registration still require a real birthdate.
