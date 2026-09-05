/* eslint-disable no-console */
// Splits an existing stored `profile.fullName` string into three separate
// fields (`firstName`, `lastName`, `middleName`) while keeping a derived
// (whitespace-normalized) `profile.fullName` for backward-compat lookups.
//
// Run manually from vella_backend/:
//   node scripts/splitFullName.js            (apply writes)
//   node scripts/splitFullName.js --dry-run  (preview only, no writes)
//
// Idempotent: documents that already carry `profile.firstName` are skipped.
// Heuristic when only `fullName` exists: the first token = firstName, the
// last token = lastName, and everything in between (if any) = middleName.
// When the split fields already exist, only the derived `fullName` is
// recomputed from the three parts so it stays in sync.

const { db } = require("../src/config/firebase");

const normalizePart = (raw) =>
  String(raw ?? "").trim().replace(/\s+/g, " ");

const buildFullName = ({ firstName, lastName, middleName } = {}) => {
  const first = normalizePart(firstName);
  const last = normalizePart(lastName);
  const middle = normalizePart(middleName);
  const parts = [];
  if (first) parts.push(first);
  if (middle) parts.push(middle);
  if (last) parts.push(last);
  return parts.join(" ");
};

// Splits a raw full-name string into { firstName, lastName, middleName }.
const splitFullName = (raw) => {
  const full = normalizePart(raw);
  if (!full) return { firstName: "", lastName: "", middleName: "" };

  const tokens = full.split(" ");
  if (tokens.length === 1) {
    return { firstName: tokens[0], lastName: "", middleName: "" };
  }

  const firstName = tokens[0];
  const lastName = tokens[tokens.length - 1];
  const middleName = tokens.slice(1, tokens.length - 1).join(" ");

  return { firstName, lastName, middleName };
};

const sameName = (existing, candidate) =>
  normalizePart(existing) === normalizePart(candidate);

async function migrate(dryRun) {
  const snapshot = await db.collection("users").get();

  let updated = 0;
  let processed = 0;
  const writes = [];

  snapshot.forEach((doc) => {
    const data = doc.data() || {};
    const profile = data.profile || {};

    const hasAnyNameField =
      profile.firstName !== undefined ||
      profile.lastName !== undefined ||
      profile.middleName !== undefined ||
      profile.fullName !== undefined;

    if (!hasAnyNameField) {
      return;
    }

    processed += 1;

    let parts = {
      firstName: profile.firstName,
      lastName: profile.lastName,
      middleName: profile.middleName,
    };

    if (profile.fullName !== undefined) {
      if (parts.firstName !== undefined || parts.lastName !== undefined) {
        // Split fields already set — only recompute the derived fullName to
        // keep it in sync with the three parts.
        parts.firstName = normalizePart(parts.firstName);
        parts.lastName = normalizePart(parts.lastName);
        parts.middleName = normalizePart(parts.middleName);
      } else {
        // Only the legacy fullName exists — destructively split it.
        parts = splitFullName(profile.fullName);
      }
    } else if (parts.firstName !== undefined || parts.lastName !== undefined) {
      // No stored fullName, but split fields exist — normalize them so the
      // recomputed fullName is consistent.
      parts.firstName = normalizePart(parts.firstName);
      parts.lastName = normalizePart(parts.lastName);
      parts.middleName = normalizePart(parts.middleName);
    }

    const nextFullName = buildFullName(parts);

    const write = {
      "profile.firstName": parts.firstName,
      "profile.lastName": parts.lastName,
      "profile.middleName": parts.middleName,
      "profile.fullName": nextFullName,
    };

    const patchChanged =
      normalizePart(write["profile.firstName"]) !==
        normalizePart(profile.firstName) ||
      normalizePart(write["profile.lastName"]) !==
        normalizePart(profile.lastName) ||
      normalizePart(write["profile.middleName"]) !==
        normalizePart(profile.middleName) ||
      normalizePart(write["profile.fullName"]) !==
        normalizePart(profile.fullName);

    if (patchChanged) {
      if (!dryRun) {
        writes.push(
          db.collection("users").doc(doc.id).update(write)
        );
      }
      updated += 1;
      console.log(
        `${dryRun ? "[DRY-RUN] " : ""}[splitFullName] ${doc.id}: ` +
          `"${profile.fullName || ""}" -> ` +
          `${parts.firstName} | ${parts.middleName} | ${parts.lastName}`
      );
    }
  });

  if (dryRun) {
    console.log(
      `\nDRY-RUN complete. Would update: ${updated}, untouched: ` +
        `${processed - updated}. No writes were made.`
    );
    return;
  }

  await Promise.all(writes);

  console.log(
    `\nDone. Profiles scanned: ${processed}, updated: ${updated}, untouched: ` +
      `${processed - updated}.`
  );
}

const dryRun = process.argv.includes("--dry-run");

migrate(dryRun)
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exit(1);
  });