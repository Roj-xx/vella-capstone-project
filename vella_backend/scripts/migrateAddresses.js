/* eslint-disable no-console */
// Migrates existing donor profile address strings to the unified canonical
// (PSGC) labels used by BOTH the mobile app and the web admin dashboard.
//
// Run manually from vella_backend/:
//   node scripts/migrateAddresses.js
//
// Idempotent: values already canonical are left untouched. If a stored value
// cannot be matched unambiguously to the canonical dataset, it is left as-is
// rather than risk corrupting the record.

const fs = require("fs");
const path = require("path");
const { db } = require("../src/config/firebase");

const CANONICAL_PATH = path.resolve(
  __dirname,
  "../../vella_mobile_application/assets/data/ph_addresses.json"
);

const canonical = JSON.parse(fs.readFileSync(CANONICAL_PATH, "utf8"));

// Old (pre-unification) region labels -> canonical region_name.
const REGION_ALIASES = {
  "MIMAROPA Region": "Region IV-B (MIMAROPA)",
  "Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)":
    "Autonomous Region in Muslim Mindanao (ARMM)",
  "Bangsamoro Autonomous Region In Muslim Mindanao (Barmm)":
    "Autonomous Region in Muslim Mindanao (ARMM)",
};

// User-facing canonical region labels (used in the dropdowns).
const regionNames = Object.keys(canonical);

const normalize = (value) =>
  String(value || "")
    .replace(/\(.*?\)/g, "") // drop parenthetical suffixes like (Pob.)
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const matchIn = (options, needle) => {
  const target = normalize(needle);
  if (!target) return undefined;

  const hits = options.filter((o) => normalize(o) === target);
  return hits.length === 1 ? hits[0] : undefined;
};

// Canonicalize a stored (region, province, municipality, barangay) tuple.
const canonicalize = (stored) => {
  const result = { ...stored };

  // Region
  const rawRegion = String(stored.region || "").trim();
  if (REGION_ALIASES[rawRegion]) {
    result.region = REGION_ALIASES[rawRegion];
  } else if (!regionNames.includes(rawRegion)) {
    // Leave unmatched region labels unchanged.
    return result;
  }

  const regionObj = canonical[result.region];
  if (!regionObj) return result;

  const provinces = Object.keys(regionObj);
  const province = matchIn(provinces, stored.province);
  if (!province) return result;
  result.province = province;

  const municipalities = Object.keys(regionObj[province]);
  const municipality = matchIn(municipalities, stored.municipality);
  if (!municipality) return result;
  result.municipality = municipality;

  const barangays = regionObj[province][municipality] || [];
  const barangay = matchIn(barangays, stored.barangay);
  if (!barangay) return result;
  result.barangay = barangay;

  return result;
};

async function migrate() {
  const snapshot = await db.collection("users").get();

  let updated = 0;
  let processed = 0;
  const writes = [];

  snapshot.forEach((doc) => {
    const data = doc.data() || {};
    const profile = data.profile || {};
    const stored = {
      region: profile.region,
      province: profile.province,
      municipality: profile.municipality,
      barangay: profile.barangay,
    };

    // Only migrate documents that actually carry address fields.
    if (
      stored.region === undefined &&
      stored.province === undefined &&
      stored.municipality === undefined &&
      stored.barangay === undefined
    ) {
      return;
    }

    processed += 1;

    const canonicalized = canonicalize(stored);
    const changed =
      (canonicalized.region || "") !== (stored.region || "") ||
      (canonicalized.province || "") !== (stored.province || "") ||
      (canonicalized.municipality || "") !== (stored.municipality || "") ||
      (canonicalized.barangay || "") !== (stored.barangay || "");

    if (changed) {
      writes.push(
        db
          .collection("users")
          .doc(doc.id)
          .update({
            "profile.region": canonicalized.region,
            "profile.province": canonicalized.province,
            "profile.municipality": canonicalized.municipality,
            "profile.barangay": canonicalized.barangay,
          })
      );
      updated += 1;
      console.log(
        `[migrate] ${doc.id}: ${stored.region}/${stored.province}/` +
          `${stored.municipality}/${stored.barangay} -> ` +
          `${canonicalized.region}/${canonicalized.province}/` +
          `${canonicalized.municipality}/${canonicalized.barangay}`
      );
    }
  });

  await Promise.all(writes);

  console.log(
    `\nDone. Profiles scanned: ${processed}, updated: ${updated}, untouched: ${
      processed - updated
    }.`
  );
}

migrate()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exit(1);
  });