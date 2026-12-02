# Handoff plan: unverified birthdates for imported donors

Status: CONFIRMED by owner. Nothing implemented yet.

## Problem
Old paper records only have donation dates and the donor's *age at that time*, not a birthdate. Birthdate is required everywhere (import, validator, mobile linking), so imports are blocked.

## Decision (owner's proposal)
1. Import template: replace **Birthdate** with **Age at donation** (whole number). A Birthdate column stays optional; if given, it wins and the donor is verified.
2. If only age is given: store placeholder `dateOfBirth = "<year>-01-01"`, where `<year> = referenceDonationYear - age`. Store `profile.dateOfBirthVerified = false`.
3. Absent field = verified (so **no migration**; every existing donor stays verified).
4. Web `ViewDonorApproved.jsx`: show an **Unverified** badge beside Date of Birth; add an **Age** field computed from DOB. New layout (3 per row):
   - Full Name | Date of Birth (+badge) | Age
   - Gender | Mobile Number | Region
   - Province | Municipality | Barangay
5. Mobile linking: for unverified records, do NOT use birthdate to match. OTP to the number on file is the security layer. After linking succeeds, if the record is unverified, prompt the donor for their real birthdate, save it, and set `dateOfBirthVerified = true`.

## Age reference date (decided)
Age is "age at the donor's **last donation date**"; if that is blank, use the **earliest** past-donation row on that donor. Placeholder year = that date's year minus age.

## Risks found in the code (these are what could break)

| # | Where | What breaks if untouched | Fix |
|---|-------|--------------------------|-----|
| 1 | `vella_backend/src/helpers/donorImportRules.js` `standardizeDonorRow` | Rejects any row without a valid `dateOfBirth` ("Birthdate is not a valid date.") | Accept `age` + reference date; derive placeholder; set `dateOfBirthVerified:false`. Validate age 16-100 (match existing eligibility rules). |
| 2 | `vella_backend/src/services/donorImportService.js` (writes `profile` ~line 136) | New flag never saved | Add `dateOfBirthVerified` to the `profile` object (only write `false`). |
| 3 | Same file, `existsAlready` + in-file duplicate key (~lines 38-46, 84) use mobile + DOB + name | Placeholder DOB can collide or miss real duplicates; re-importing same file gives a different year if run in another year (year is from donation, so stable, OK) | Keep rule, but it is fine because year derives from the donation date, not today. Add a test for re-import = "already exists". |
| 4 | `vella_backend/src/services/accountLinkService.js` `findManualCandidate` (~line 164) queries `profile.dateOfBirth == dob` | **Linking an unverified donor fails** because the donor does not know the placeholder | Query by `profile.mobileNumber` (normalized) for claimable records and match on name; use DOB only when the record is verified. Keep OTP + `isClaimable` + mobile check. APP/LINKED duplicate detection stays name + DOB. |
| 5 | Same file `buildCandidateInfo` (~line 256) returns `dateOfBirth` to the app "record found" screen | App would display the fake date | Return `dateOfBirthVerified`; app hides/replaces DOB row when false. |
| 6 | `vella_backend/src/services/donationImportService.js` `findDonorUid` (~lines 31-48) finds donors by mobile + birthdate (legacy "Donations" sheet) | Rows for unverified donors cannot be found by birthdate | Allow Donor ID, or mobile + name for unverified donors. New single-sheet flow links by `donorRowNumber`, so it is unaffected. |
| 7 | Web `src/lib/donorImport.js` FIELDS (line 16: Birthdate `required: true`), `checkRows` (~line 218), dup key (~266) | Template/preview still demand birthdate | Add `age` field (aliases: age, ageatdonation), make Birthdate optional, require one of the two; compute the same placeholder client-side for the preview. |
| 8 | Web `src/lib/donorImportTemplate.js` (header line ~118, `dateRule("Birthdate")` ~161, notes ~173) | Template still says Birthdate required | Add Age column (whole-number validation), update the notes. Check `ImportDonors.jsx` copy. |
| 9 | Web `ManageDonors.jsx` (lines ~258-289, ~361, ~509, ~774) builds the donor object from `profile` | `dateOfBirthVerified` not passed to the modal | Pass `dateOfBirthVerified: profile.dateOfBirthVerified !== false`. |
| 10 | Web `EditDonorApproved/Pending/Reject.jsx` edit DOB | Editing DOB by staff should mark it verified | On DOB change, send `dateOfBirthVerified: true`; backend `userService.js`/validators must accept it. |
| 11 | Mobile `donor_record_matching_screen.dart`, `donor_record_found_screen.dart`, `registration_service.dart` pass `dateOfBirth` to `/send-otp` and `/link` | Registrant must still type a DOB (form requirement). It will not match the placeholder | Backend ignores DOB for unverified records (item 4); app flow can stay as is. |
| 12 | Mobile post-link: no screen exists to collect the real DOB | Donor stays unverified forever | After `AuthService.restoreSession()` in `_linkRecord`, if profile `dateOfBirthVerified == false`, push a "Confirm your birthdate" screen (reuse the date picker from `profile_setup_screen.dart`/`edit_profile_screen.dart`), call the profile-update endpoint, refresh session. |
| 13 | Age shown from placeholder is **approximate** (age at donation + years since) | Eligibility (`eligibility_sheet.dart`, `age_from_birthdate.dart`) uses DOB. A placeholder can mark a donor wrongly ineligible/over-age | Show "~" or the badge next to Age when unverified; treat as approximate in docs. |
| 14 | Reports/age charts if any use `profile.dateOfBirth` | Skewed by placeholder | Grep `dateOfBirth` in `vella_web_portal/src/pages` reports; exclude or flag unverified. |

## Safeguards: how each break is prevented (REQUIRED, not optional)

Golden rule: **additive only.** Every change must leave the old path (verified donor with a real DOB) behaving byte-for-byte as today. A missing `dateOfBirthVerified` means verified. The agent must run the full existing test suites before and after and show they still pass.

1. **Linking (items 4, 11), most dangerous.**
   - Verified record (flag absent or true): keep the current lookup unchanged (name + DOB + mobile + OTP).
   - Unverified record: look up by normalized mobile number, then filter by name. Still require `isClaimable`, mobile match and a valid OTP.
   - If more than one unverified record matches name + mobile (shared family phone, same name), do NOT guess. Return a clear error ("We found more than one record, please contact the blood bank") instead of linking the wrong one.
   - `getDuplicateEmail` and APP/LINKED duplicate detection stay name + DOB. They must never match placeholder records.
   - The flag is never trusted from the client at link time; the server reads it from the stored record.
2. **Eligibility 18-65 (item 13), found in `vella_mobile_application/lib/widgets/eligibility_sheet.dart` (uses `UserSession().currentUser.birthdate`, called from `donation_screen.dart:499` and `request_screen.dart:1551`).** A placeholder can push a real eligible donor over 65 (e.g. 60 at donation, placeholder says 66 now) or under 18, and block them. Fix: add `dateOfBirthVerified` to `UserSession`/`auth_service.dart:135`; when it is false, pass `birthdate: null` to the eligibility check (skip the age gate, as it already does for null) and route the donor to the "Confirm your birthdate" screen first. Add a Dart test for it.
3. **Import validation (item 1).** Age must be a whole number in a sensible range (use 18-65 to match eligibility; rows outside it are skipped with a plain reason, never crash). A row with neither age nor birthdate is skipped with a clear message. A row with a real birthdate behaves exactly as before. Never produce an invalid date (Jan 1 of year-age is always valid; reject year < 1900).
4. **Duplicates (item 3).** Placeholder year comes from the donation date, not today, so re-importing the same file in a later year gives the same DOB and is detected as "Donor already exists". Add a test for it. Known limit: two different people with the same name + mobile + age bucket in one file collapse into one; the skip reason must say so.
5. **Legacy Donations sheet (item 6).** Do not remove the mobile + birthdate path. Add fallback: Donor ID, or mobile + name when the donor is unverified. Existing behavior for verified donors is unchanged.
6. **Staff edits (item 10).** Only the server sets `dateOfBirthVerified = true`, and only when a new, valid `dateOfBirth` is saved by (a) the donor on their own profile or (b) an admin edit. Whitelist the field in `userService.js` (~line 112 field list) and `donorApplicationService.js` (~line 379). Validators (`userValidator.js`, `donorApplicationValidator.js`) keep requiring a DOB on the Add Donor and registration forms.
7. **Display (items 5, 9, 13).** Wherever an unverified DOB or the age derived from it is shown (web modal, mobile record-found screen, tables/exports in `ManageDonors.jsx` line ~870 "Date of Birth" export column), mark it unverified, e.g. "(Unverified)". The CSV/Excel/PDF export must not present the placeholder as a real birthdate.
8. **Reports (item 14).** Grep other web pages for age/DOB use before shipping; none found in `src` besides the files listed, but the agent must re-check and exclude unverified donors from any age statistic.
9. **Old app versions.** Older APKs will ignore the new field and may show the placeholder DOB on the record-found screen. That is cosmetic and acceptable; the link flow still works because the backend no longer needs the DOB for unverified records.

## Rollout order (so nothing is ever half-working)
1. Deploy backend first (additive; accepts both old and new payloads). 2. Then web portal. 3. Then mobile build. Do not import any age-only data until all three are live, otherwise unverified donors can exist before the linking fix is deployed.
Rollback: the flag is additive. To revert, deploy the previous build; unverified records remain valid documents and can be linked once the fix is back. Take a Firestore export before the first age-only import (the app already has an import undo: `donorImports` batches).

## Definition of done
- Backend `npm test`, web lint + build, and `flutter test` all pass, with the existing tests unchanged and new tests added for: age-only import, re-import duplicate, unverified link (success, ambiguous match, wrong OTP, wrong mobile), verified link unchanged, post-link DOB update sets verified, eligibility skipped when unverified.
- Manual check of: import a file with age-only and real-birthdate rows; view modal layout and badge; link an unverified donor in the app and be prompted for DOB; donate-eligibility screen for an unverified donor.

## Order of work (each step independently testable)
1. Backend rules + import service + tests (`vella_backend/test/donorImport.test.js`, `donationImport.test.js`).
2. Backend account-link change + tests (`accountLink.test.js`): unverified match by name + mobile; verified behaviour unchanged.
3. Backend profile-update accepts `dateOfBirth` + `dateOfBirthVerified:true`.
4. Web import lib + template + ImportDonors copy.
5. Web `ViewDonorApproved.jsx` layout, badge, age; pass flag from `ManageDonors.jsx`.
6. Mobile record-found display + post-link "confirm birthdate" screen + tests (`registration_flow_test.dart`).
7. Run: backend `npm test`, web build/lint, `flutter test`.

## Do not break (regression checklist)
- Add Donor form (`AddDonor.jsx`) and walk-in modals still require a real DOB.
- Existing donors (no flag) behave exactly as today, including linking by name + DOB + mobile + OTP.
- Security: linking an unverified record must still require the mobile number on file AND the OTP.
- `DATA_IMPORT_PLAN.md` documents the import; update it.
