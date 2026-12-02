import * as XLSX from "xlsx";
import phAddresses from "../assets/data/ph_addresses.json";

// Spreadsheet import of donors: template, file reading and row checks. The
// server re-checks every row, so this only gives staff an early, clear preview.

export const IMPORT_CHUNK = 100; // rows per request; the server accepts up to 100
export const MAX_IMPORT_ROWS = 3000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const FIELDS = [
  { key: "firstName", label: "First name", required: true, aliases: ["firstname", "givenname"] },
  { key: "middleName", label: "Middle name", aliases: ["middlename", "middleinitial"] },
  { key: "lastName", label: "Last name", required: true, aliases: ["lastname", "surname", "familyname"] },
  { key: "nameSuffix", label: "Suffix", aliases: ["suffix", "namesuffix"] },
  { key: "dateOfBirth", label: "Birthdate", aliases: ["birthdate", "dateofbirth", "birthday", "dob"] },
  { key: "age", label: "Age at donation", aliases: ["age", "ageatdonation"] },
  { key: "gender", label: "Sex", required: true, aliases: ["sex", "gender"] },
  { key: "mobileNumber", label: "Mobile number", required: true, aliases: ["mobilenumber", "mobile", "contactnumber", "phone", "phonenumber"] },
  { key: "region", label: "Region", required: true, aliases: ["region"] },
  { key: "province", label: "Province", required: true, aliases: ["province"] },
  { key: "municipality", label: "City/Municipality", required: true, aliases: ["citymunicipality", "municipality", "city", "citymun", "town"] },
  { key: "barangay", label: "Barangay", required: true, aliases: ["barangay", "brgy"] },
  { key: "bloodType", label: "Blood type", required: true, aliases: ["bloodtype", "blood", "bloodgroup"] },
  { key: "donorType", label: "Donor type", required: true, aliases: ["donortype", "type"] },
  { key: "lastDonationDate", label: "Last donation date", aliases: ["lastdonationdate", "lastdonation", "lastdonated"] },
];

// Past-donation columns on the Donors sheet, after the donor columns. A row with
// only these filled belongs to the donor row above it.
const DONATION_COLUMNS = [
  { key: "donationDate", label: "Donation date", aliases: ["donationdate", "dateofdonation"] },
  { key: "place", label: "Place", aliases: ["place", "donationplace", "venue", "location"] },
  { key: "note", label: "Note", aliases: ["note", "notes", "remarks"] },
];

// Columns of the old, optional "Donations" sheet (still read if a file has it).
const DONATION_FIELDS = [
  { key: "donorId", label: "Donor ID", aliases: ["donorid", "id", "donoruid"] },
  { key: "mobileNumber", label: "Mobile number", aliases: ["mobilenumber", "mobile", "contactnumber", "phone", "phonenumber"] },
  { key: "dateOfBirth", label: "Birthdate", aliases: ["birthdate", "dateofbirth", "birthday", "dob"] },
  { key: "donationDate", label: "Donation date", aliases: ["donationdate", "dateofdonation", "date", "donated"] },
  { key: "place", label: "Place", aliases: ["place", "location", "venue"] },
  { key: "note", label: "Note", aliases: ["note", "notes", "remarks"] },
];

const DATE_FIELDS = new Set(["dateOfBirth", "lastDonationDate", "donationDate"]);
const norm = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");

// --- Template ---------------------------------------------------------------

// The template (with dropdowns) is built by donorImportTemplate.js, which loads
// ExcelJS only when it is needed.
export const downloadTemplate = async () => {
  const { downloadTemplate: build } = await import("./donorImportTemplate");
  await build(FIELDS.map((field) => field.label));
};

// --- Reading a file ---------------------------------------------------------

// Excel stores dates as day numbers (32937 = 1990-03-05). Plain arithmetic in
// UTC, so no timezone can shift a birthdate by a day.
const fromSerial = (serial) =>
  new Date(Math.round((Math.floor(serial) - 25569) * 86400000)).toISOString().slice(0, 10);

const cellValue = (key, value) => {
  if (typeof value === "number") {
    if (DATE_FIELDS.has(key)) return value > 0 && value < 80000 ? fromSerial(value) : String(value);
    if (key === "mobileNumber") return String(Math.trunc(value)); // Excel dropped the leading 0
    return String(value);
  }
  return clean(value);
};

// Reads one sheet into [{ rowNumber, ...fields }] using the heading aliases.
const readSheet = (sheet, fields) => {
  const lines = sheet ? XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: "", blankrows: false }) : [];
  const columns = new Map();
  (lines[0] || []).forEach((heading, index) => {
    const field = fields.find((f) => f.aliases.includes(norm(heading)));
    if (field && !columns.has(field.key)) columns.set(field.key, index);
  });
  const rows = lines
    .slice(1)
    .map((line, index) => {
      const row = { rowNumber: index + 2 };
      fields.forEach(({ key }) => {
        row[key] = columns.has(key) ? cellValue(key, line[columns.get(key)]) : "";
      });
      return row;
    })
    .filter((row) => fields.some(({ key }) => row[key] !== ""));
  return { lines, columns, rows };
};

const tooMany = (count) => {
  if (count > MAX_IMPORT_ROWS) {
    throw new Error(`That file has ${count} rows. Import up to ${MAX_IMPORT_ROWS} at a time.`);
  }
};

// Returns { rows, donations }. rows: donor rows [{ rowNumber, ...fields }].
// donations: [{ rowNumber, donorRowNumber, donationDate, place, note }] from the
// Donors sheet (donorRowNumber = the donor row they belong to, null when no
// donor is above), plus rows of an old "Donations" sheet if present. Throws an
// Error with a plain-language message when the file can't be used.
export const readImportFile = async (file) => {
  if (file.size > MAX_FILE_BYTES) throw new Error("That file is over 5 MB.");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", raw: true });
  const donationSheet = workbook.Sheets.Donations;
  const firstName = workbook.SheetNames[0];
  const donorSheet = workbook.Sheets.Donors || (firstName && firstName !== "Donations" ? workbook.Sheets[firstName] : null);
  if (!donorSheet && !donationSheet) throw new Error("The file has no sheets.");

  const donorsRead = readSheet(donorSheet, [...FIELDS, ...DONATION_COLUMNS]);
  const donors = { ...donorsRead, rows: [] };
  const donations = [];
  let current = null;
  donorsRead.rows.forEach((raw) => {
    const hasDonation = DONATION_COLUMNS.some(({ key }) => raw[key] !== "");
    if (FIELDS.some(({ key }) => raw[key] !== "")) {
      const row = { ...raw };
      DONATION_COLUMNS.forEach(({ key }) => delete row[key]);
      donors.rows.push(row);
      current = raw.rowNumber;
    } else if (!hasDonation) return;
    if (hasDonation) {
      donations.push({
        rowNumber: raw.rowNumber, donorRowNumber: current,
        donationDate: raw.donationDate, place: raw.place, note: raw.note,
      });
    }
  });
  const legacy = readSheet(donationSheet, DONATION_FIELDS).rows;
  donations.push(...legacy);

  if (donorSheet) {
    const onlySheet = !donationSheet;
    if (onlySheet && !donors.lines.length) throw new Error("The sheet is empty.");
    const missing = FIELDS.filter((f) => f.required && !donors.columns.has(f.key)).map((f) => f.label);
    if (!donors.columns.has("dateOfBirth") && !donors.columns.has("age")) missing.push("Birthdate or Age at donation");
    if (missing.length && (donors.rows.length || onlySheet)) {
      throw new Error(`Missing column(s): ${missing.join(", ")}. Use the template.`);
    }
  }
  if (!donors.rows.length && !donations.length) throw new Error("No donor rows found under the column names.");
  tooMany(donorsRead.rows.length);
  tooMany(legacy.length);
  return { rows: donors.rows, donations };
};

// --- Checking rows ----------------------------------------------------------

const nameAliases = (name) => {
  const base = norm(name.replace(/\(.*\)/, ""));
  const inside = /\((.*)\)/.exec(name);
  return [norm(name), base, ...(inside ? [norm(inside[1])] : [])];
};

const findKey = (object, wanted, aliasesOf = (key) => [norm(key)]) => {
  const target = norm(wanted);
  return Object.keys(object).find((key) => aliasesOf(key).includes(target)) ?? null;
};

// Matches typed region/province/city/barangay to the Add Donor lists.
const matchAddress = ({ region, province, municipality, barangay }) => {
  const regionKey = findKey(phAddresses, region, nameAliases);
  if (!regionKey) return { error: `Region "${region}" is not in the list.` };
  const provinceKey = findKey(phAddresses[regionKey], province, nameAliases);
  if (!provinceKey) return { error: `Province "${province}" is not in ${regionKey}.` };
  const cities = phAddresses[regionKey][provinceKey];
  const cityKey = findKey(cities, municipality, nameAliases);
  if (!cityKey) return { error: `City/Municipality "${municipality}" is not in ${provinceKey}.` };
  const found = (Array.isArray(cities[cityKey]) ? cities[cityKey] : []).find(
    (name) => norm(name) === norm(barangay)
  );
  if (!found) return { error: `Barangay "${barangay}" is not in ${cityKey}.` };
  return { region: regionKey, province: provinceKey, municipality: cityKey, barangay: found };
};

// "YYYY-MM-DD" for a real date that isn't in the future, otherwise null.
const toIsoDate = (value) => {
  const text = clean(value);
  let parts = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(text);
  if (parts) parts = [parts[1], parts[2], parts[3]];
  else if ((parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text))) parts = [parts[3], parts[1], parts[2]];
  else return null;
  const iso = `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return null;
  return date > new Date() ? null : iso;
};

const toMobile = (value) => {
  const text = clean(value);
  if (/^\d+(\.\d+)?e[+-]?\d+$/i.test(text)) return { error: "Mobile number turned into scientific notation. Format the column as Text." };
  const digits = text.replace(/\D/g, "");
  const local = digits.startsWith("63") && digits.length === 12 ? `0${digits.slice(2)}`
    : digits.length === 10 && digits.startsWith("9") ? `0${digits}` : digits;
  return /^09\d{9}$/.test(local) ? { value: local } : { error: "Mobile number must be 09XXXXXXXXX." };
};

const GENDERS = { male: "male", m: "male", female: "female", f: "female", preferNotToSay: "prefer_not_to_say" };
const DONOR_TYPES = { firsttime: "first_time", occasional: "occasional", regular: "regular" };
const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const MIN_AGE = 18;
const MAX_AGE = 65;

// Returns { errors: [text], row } where row is what gets sent to the server.
// donationDates: the donor's past-donation dates (ISO), used as the age reference
// when there is no Last donation date. A real Birthdate wins over Age.
export const checkRow = (raw, donationDates = []) => {
  const errors = [];
  const row = { rowNumber: raw.rowNumber };

  FIELDS.filter((f) => f.required && !raw[f.key]).forEach((f) => errors.push(`${f.label} is required.`));

  row.firstName = raw.firstName;
  row.lastName = raw.lastName;
  row.middleName = raw.middleName;
  row.nameSuffix = raw.nameSuffix;

  if (raw.dateOfBirth) {
    row.dateOfBirth = toIsoDate(raw.dateOfBirth);
    if (!row.dateOfBirth) errors.push("Birthdate is not a valid date (use YYYY-MM-DD).");
  } else if (!raw.age) {
    errors.push("Birthdate or Age at donation is required.");
  }
  row.lastDonationDate = "";
  if (raw.lastDonationDate) {
    row.lastDonationDate = toIsoDate(raw.lastDonationDate);
    if (!row.lastDonationDate) errors.push("Last donation date is not a valid date (use YYYY-MM-DD).");
  }

  if (!raw.dateOfBirth && raw.age) {
    const age = /^\d+$/.test(raw.age) ? Number(raw.age) : NaN;
    const reference = row.lastDonationDate || [...donationDates].sort()[0];
    if (!(age >= MIN_AGE && age <= MAX_AGE)) errors.push(`Age must be a whole number from ${MIN_AGE} to ${MAX_AGE}.`);
    else if (raw.lastDonationDate && !row.lastDonationDate) errors.push("Age needs a valid Last donation date.");
    else if (!reference) errors.push("Age needs a Last donation date or a donation date.");
    else if (Number(reference.slice(0, 4)) - age < 1900) errors.push("Age and donation date give a birth year before 1900.");
    else {
      row.age = age;
      row.ageReferenceDate = reference;
      row.placeholderDateOfBirth = `${Number(reference.slice(0, 4)) - age}-01-01`; // preview only, the server derives its own
    }
  }

  if (raw.gender) {
    row.gender = GENDERS[norm(raw.gender).replace("prefernottosay", "preferNotToSay")];
    if (!row.gender) errors.push("Sex must be Male, Female or Prefer not to say.");
  }

  if (raw.mobileNumber) {
    const mobile = toMobile(raw.mobileNumber);
    if (mobile.error) errors.push(mobile.error);
    else row.mobileNumber = mobile.value;
  }

  if (raw.region && raw.province && raw.municipality && raw.barangay) {
    const address = matchAddress(raw);
    if (address.error) errors.push(address.error);
    else Object.assign(row, address);
  }

  if (raw.bloodType) {
    const blood = raw.bloodType.toUpperCase().replace(/\s+/g, "");
    row.bloodType = BLOOD_TYPES.includes(blood) ? blood : norm(blood) === "notavailable" ? "not_available" : "";
    if (!row.bloodType) errors.push("Blood type is not valid.");
  }

  if (raw.donorType) {
    row.donorType = DONOR_TYPES[norm(raw.donorType)];
    if (!row.donorType) errors.push("Donor type must be First time, Occasional or Regular.");
  }

  return { errors, row };
};

// Checks every row and flags repeats inside the file. Donors who already exist
// in the system are skipped by the server and listed in the result.
export const checkRows = (rows, donations = []) => {
  const seen = new Map();
  const datesOf = new Map();
  donations.forEach((d) => {
    const date = d.donorRowNumber != null && d.donationDate ? toIsoDate(d.donationDate) : null;
    if (date) datesOf.set(d.donorRowNumber, [...(datesOf.get(d.donorRowNumber) || []), date]);
  });
  return rows.map((raw) => {
    const { errors, row } = checkRow(raw, datesOf.get(raw.rowNumber));
    if (!errors.length) {
      const key = [row.mobileNumber, row.dateOfBirth || row.placeholderDateOfBirth, norm(`${row.firstName}${row.middleName}${row.lastName}${row.nameSuffix}`)].join("|");
      if (seen.has(key)) errors.push(`Same donor as row ${seen.get(key)}.`);
      else seen.set(key, raw.rowNumber);
    }
    return { rowNumber: raw.rowNumber, name: [raw.firstName, raw.lastName].filter(Boolean).join(" ") || "—", errors, row };
  });
};

// Checks past-donation rows. A donation from the Donors sheet (donorRowNumber)
// belongs to the donor row above it and uses that donor's mobile number and
// birthdate. A legacy "Donations" sheet row names the donor by Donor ID, or by
// mobile number plus birthdate. The server finds the donor, also among donors
// imported in the same file. checkedDonors is the result of checkRows.
// Returns [{ rowNumber, label, date, errors, row }].
export const checkDonations = (rawRows, checkedDonors = []) => {
  const seen = new Map();
  const donorByRow = new Map(checkedDonors.map((donor) => [donor.rowNumber, donor]));
  return rawRows.map((raw) => {
    const errors = [];
    const row = { rowNumber: raw.rowNumber };
    const linked = raw.donorRowNumber !== undefined;
    const donor = linked ? donorByRow.get(raw.donorRowNumber) : null;

    const date = raw.donationDate ? toIsoDate(raw.donationDate) : null;
    if (!raw.donationDate) errors.push("Donation date is required.");
    else if (!date) errors.push("Donation date is not a valid date (use YYYY-MM-DD, not in the future).");
    else row.donationDate = date;

    const donorId = clean(raw.donorId).toUpperCase();
    if (linked) {
      if (!donor) errors.push("No donor above this donation.");
      else if (donor.errors.length) errors.push(`The donor in row ${donor.rowNumber} has errors, so this donation is not imported.`);
      else {
        row.mobileNumber = donor.row.mobileNumber;
        row.dateOfBirth = donor.row.dateOfBirth;
        // Age-only donors have no real birthdate, so the server finds them by mobile + name.
        const { firstName, lastName, middleName, nameSuffix } = donor.row;
        Object.assign(row, { firstName, lastName, middleName, nameSuffix });
      }
    } else if (donorId) {
      if (/^VL-\d{4}-\d+$/.test(donorId)) row.donorId = donorId;
      else errors.push("Donor ID must look like VL-2026-0011.");
    } else {
      const mobile = raw.mobileNumber ? toMobile(raw.mobileNumber) : null;
      const birth = raw.dateOfBirth ? toIsoDate(raw.dateOfBirth) : null;
      if (!raw.mobileNumber && !raw.dateOfBirth) errors.push("Give a Donor ID, or both Mobile number and Birthdate.");
      else {
        if (!raw.mobileNumber) errors.push("Mobile number is required when there is no Donor ID.");
        else if (mobile.error) errors.push(mobile.error);
        else row.mobileNumber = mobile.value;
        if (!raw.dateOfBirth) errors.push("Birthdate is required when there is no Donor ID.");
        else if (!birth) errors.push("Birthdate is not a valid date (use YYYY-MM-DD).");
        else row.dateOfBirth = birth;
      }
    }

    if (raw.place.length > 150) errors.push("Place is over 150 characters.");
    else if (raw.place) row.place = raw.place;
    if (raw.note.length > 300) errors.push("Note is over 300 characters.");
    else if (raw.note) row.note = raw.note;

    if (!errors.length) {
      const key = `${row.donorId || `${row.mobileNumber}|${row.dateOfBirth}|${row.firstName}${row.middleName}${row.lastName}${row.nameSuffix}`}|${row.donationDate}`;
      if (seen.has(key)) errors.push(`Same donation as row ${seen.get(key)}.`);
      else seen.set(key, raw.rowNumber);
    }
    return { rowNumber: raw.rowNumber, donorRowNumber: raw.donorRowNumber, label: donor?.name || row.donorId || row.mobileNumber || donorId || clean(raw.mobileNumber) || "—", date: row.donationDate || "—", errors, row };
  });
};
