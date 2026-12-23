# VELLA Changelog

This file summarizes the major changes to VELLA, a blood donation platform
made up of an Android app, a web portal, and a backend service. It focuses on
changes that affect donors, staff, and administrators rather than listing every
small code or design change.

## v0.10.0 - November 30, 2026

The release notes describe this version as a safer donor-import and more
complete donation-history release.

- Staff can import donors and past donations from a spreadsheet, review the
  proposed changes, and use import history to undo an import.
- Existing donor records can be linked to an app account using a one-time SMS
  verification code sent to the phone number on file.
- Historical donations are included in donation history, rewards, reports,
  charts, and goal progress.
- Reports can account for changes to previously completed months and project
  results through the end of the current month.
- Donors receive a thank-you notification after a donation is recorded, and
  staff announcements can be delivered in the app.
- The app keeps Learn progress, celebrates newly reached levels, adds a
  referral shortcut, and provides a password-reset path from Change Password.

## v0.9.0 - November 28, 2026

This milestone connected the main Learn, Rewards, event, and notification
experiences across the app, portal, and backend.

- Added a Rewards Hub with points, experience (XP), levels, badges, donation
  history, and referral codes. Rewards are calculated from verified activity.
- Added an optional leaderboard, Gallooner recognition, and event invitations
  that donors can accept or decline.
- Added Learn lessons and quizzes. Staff can publish lesson content, and quiz
  results can award XP.
- Added eligibility reminders, event invitations and responses, and
  notifications for drives, matching blood requests, rewards, lessons, and
  other updates.
- Added mobile notification preferences, leaderboard visibility controls, and
  account deletion requests.
- Donation drives and blood requests gained clearer processing and completion
  states, live refresh, attendance checks, and protection against invalid
  dates or late sign-ups.
- Added a system-admin activity log, demo-mode settings, and SMS alerts for
  relevant drives and blood requests.
- Improved the mobile eligibility checker so donors can save progress and
  resume or retake the check when appropriate.

## October 2026

- Added an in-app feedback system and a staff feedback-management page.
- Added reports and analytics, with feedback access restricted to system
  administrators.
- Added privacy and security controls, including in-app password changes.
- Improved donor profiles, donor-record matching, and donation summaries.
- Replaced hardcoded website counts with live portal statistics.

## September 2026 - Initial releases and core workflows

- Launched the first Android beta and connected it to the production backend.
- Established the main donor workflows: account and profile setup, donor
  verification, donation-drive sign-up, blood-request participation, and
  notifications.
- Added staff and system-administrator tools for managing donors, drives,
  requests, and announcements.
- Added support for incomplete or unverified donor applications, unknown blood
  type, and eligible non-verified participants where appropriate.
- Added Google sign-in, improved session-expiry handling, and refined donor
  profile and drive-roster behavior.
- Added mobile Help Center, About, Feedback, and offline screens, along with a
  privacy policy and public release-notes page.
- Published the VELLA website landing page and Android download information.