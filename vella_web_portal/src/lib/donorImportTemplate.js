// The Excel template for the donor import, with dropdowns so values can be
// picked instead of typed. ExcelJS is loaded only when the template is
// downloaded. Province, City/Municipality and Barangay depend on the choice
// before them (named ranges + INDIRECT, which Excel and LibreOffice support).

import phAddresses from "../assets/data/ph_addresses.json";

const LAST_ROW = 3001; // the importer accepts up to 3,000 rows
const REGION_COUNT = Object.keys(phAddresses).length;

const SEX = ["Male", "Female", "Prefer not to say"];
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Not available"];
const DONOR_TYPE = ["First time", "Occasional", "Regular"];

const pad = (n, width) => String(n).padStart(width, "0");
const barangaysOf = (value) => (Array.isArray(value) ? value : Object.values(value ?? {}));

const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF870013" } };

// Fills the hidden Lists sheet and defines one named range per region (its
// provinces), province (its cities) and city (its barangays).
const writeLists = (workbook, lists) => {
  const put = (column, values) => values.forEach((value, i) => (lists.getCell(`${column}${i + 2}`).value = value));
  put("A", Object.keys(phAddresses));
  put("B", SEX);
  put("C", BLOOD);
  put("D", DONOR_TYPE);

  let provinceRow = 2;
  let cityRow = 2;
  let barangayRow = 2;
  const range = (column, from, to) => `Lists!$${column}$${from}:$${column}$${to}`;

  Object.keys(phAddresses).forEach((regionName, regionIndex) => {
    const provinces = Object.keys(phAddresses[regionName]);
    const provinceStart = provinceRow;
    provinces.forEach((provinceName, provinceIndex) => {
      lists.getCell(`F${provinceRow}`).value = provinceName;
      provinceRow += 1;

      const cities = Object.keys(phAddresses[regionName][provinceName]);
      const cityStart = cityRow;
      cities.forEach((cityName, cityIndex) => {
        lists.getCell(`G${cityRow}`).value = cityName;
        cityRow += 1;

        const barangays = barangaysOf(phAddresses[regionName][provinceName][cityName]);
        if (!barangays.length) return;
        const barangayStart = barangayRow;
        barangays.forEach((name) => {
          lists.getCell(`H${barangayRow}`).value = name;
          barangayRow += 1;
        });
        workbook.definedNames.add(
          range("H", barangayStart, barangayRow - 1),
          `city_${pad(regionIndex + 1, 2)}${pad(provinceIndex + 1, 2)}${pad(cityIndex + 1, 3)}`
        );
      });
      if (cities.length) {
        workbook.definedNames.add(
          range("G", cityStart, cityRow - 1),
          `prov_${pad(regionIndex + 1, 2)}${pad(provinceIndex + 1, 2)}`
        );
      }
    });
    if (provinces.length) {
      workbook.definedNames.add(range("F", provinceStart, provinceRow - 1), `reg_${pad(regionIndex + 1, 2)}`);
    }
  });
};

const listRule = (formula, title, message) => ({
  type: "list",
  allowBlank: true,
  formulae: [formula],
  showErrorMessage: true,
  errorStyle: "stop",
  errorTitle: title,
  error: message,
});

const dateRule = (title) => ({
  type: "date",
  operator: "between",
  allowBlank: true,
  formulae: ["DATE(1900,1,2)", "TODAY()"],
  showErrorMessage: true,
  errorStyle: "stop",
  errorTitle: title,
  error: "Enter a real date that is not in the future, like 1990-03-05.",
});

const mobileRule = (cell) => ({
  type: "custom",
  allowBlank: true,
  formulae: [`AND(LEN(${cell})=11,LEFT(${cell},2)="09",ISNUMBER(--${cell}))`],
  showErrorMessage: true,
  errorStyle: "stop",
  errorTitle: "Mobile number",
  error: "Use 11 digits starting with 09, like 09171234567.",
});

// Extra columns after the donor columns: one past donation per row.
const DONATION_LABELS = ["Donation date", "Place", "Note"];

// labels: the donor column headings, in order (see FIELDS in donorImport.js).
export const buildTemplateWorkbook = (ExcelJS, labels) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Donors", { views: [{ state: "frozen", ySplit: 1 }] });
  const help = workbook.addWorksheet("Instructions");
  const lists = workbook.addWorksheet("Lists", { state: "hidden" });
  writeLists(workbook, lists);

  const allLabels = [...labels, ...DONATION_LABELS];
  const column = (label) => allLabels.indexOf(label) + 1; // 1-based
  const letter = (label) => sheet.getColumn(column(label)).letter;
  const [E, A, F, G, H, I, J, K, L, M, N, O, P, Q] = [
    "Birthdate", "Age at donation", "Sex", "Mobile number", "Region", "Province", "City/Municipality",
    "Barangay", "Blood type", "Donor type", "Last donation date", "Donation date", "Place", "Note",
  ].map(letter);

  // Hidden helper columns work out which named range each row should use.
  const helper = allLabels.length + 2;
  const [hRegion, hProvince, hCity] = [0, 1, 2].map((i) => sheet.getColumn(helper + i).letter);
  sheet.getRow(1).values = [...allLabels, "", "helper: region", "helper: province", "helper: city"];
  [0, 1, 2].forEach((i) => (sheet.getColumn(helper + i).hidden = true));

  allLabels.forEach((label, index) => {
    const cell = sheet.getRow(1).getCell(index + 1);
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = HEADER_FILL;
    sheet.getColumn(index + 1).width = Math.max(14, label.length + 4);
  });
  [H, I, J, K, P, Q].forEach((c) => (sheet.getColumn(c).width = 30));

  for (let r = 2; r <= LAST_ROW; r += 1) {
    sheet.getCell(`${hRegion}${r}`).value = {
      formula: `IFERROR("reg_"&TEXT(MATCH(${H}${r},Lists!$A$2:$A$${REGION_COUNT + 1},0),"00"),"")`,
    };
    sheet.getCell(`${hProvince}${r}`).value = {
      formula: `IFERROR("prov_"&MID(${hRegion}${r},5,2)&TEXT(MATCH(${I}${r},INDIRECT(${hRegion}${r}),0),"00"),"")`,
    };
    sheet.getCell(`${hCity}${r}`).value = {
      formula: `IFERROR("city_"&MID(${hProvince}${r},6,4)&TEXT(MATCH(${J}${r},INDIRECT(${hProvince}${r}),0),"000"),"")`,
    };

    sheet.getCell(`${G}${r}`).numFmt = "@"; // keep the leading 0 of 09XXXXXXXXX
    [E, N, O].forEach((c) => (sheet.getCell(`${c}${r}`).numFmt = "yyyy-mm-dd"));
  }

  // One validation per column range. Relative references (G2, $P2) are read
  // relative to the first cell of the range.
  const validate = (col, rule) => sheet.dataValidations.add(`${col}2:${col}${LAST_ROW}`, rule);
  validate(F, listRule("Lists!$B$2:$B$4", "Sex", "Pick Male, Female or Prefer not to say."));
  validate(L, listRule("Lists!$C$2:$C$10", "Blood type", "Pick a blood type from the list."));
  validate(M, listRule("Lists!$D$2:$D$4", "Donor type", "Pick First time, Occasional or Regular."));
  validate(H, listRule(`Lists!$A$2:$A$${REGION_COUNT + 1}`, "Region", "Pick a region from the list."));
  validate(I, listRule(`INDIRECT($${hRegion}2)`, "Province", "Pick the Region first, then a province from the list."));
  validate(J, listRule(`INDIRECT($${hProvince}2)`, "City/Municipality", "Pick the Province first, then a city or municipality from the list."));
  validate(K, listRule(`INDIRECT($${hCity}2)`, "Barangay", "Pick the City/Municipality first, then a barangay from the list."));
  validate(E, dateRule("Birthdate"));
  validate(A, {
    type: "whole",
    operator: "between",
    allowBlank: true,
    formulae: [18, 65],
    showErrorMessage: true,
    errorStyle: "stop",
    errorTitle: "Age at donation",
    error: "Enter a whole number from 18 to 65.",
  });
  validate(N, dateRule("Last donation date"));
  validate(O, dateRule("Donation date"));
  validate(G, mobileRule(`${G}2`));

  const lines = [
    "How to fill in the Donors sheet",
    "",
    "1. One donor per first row, starting at row 2. Do not change the column names in row 1.",
    "2. Required for each donor: every donor column except Middle name, Suffix, Birthdate, Age at donation and Last donation date. Birthdate or Age at donation is needed.",
    "3. Sex, Region, Province, City/Municipality, Barangay, Blood type and Donor type are dropdowns: click the cell and pick a value.",
    "4. Pick in order: Region, then Province, then City/Municipality, then Barangay. Each list depends on the one before it.",
    "5. Birthdate, Last donation date and Donation date: type a real date such as 1990-03-05 (not in the future).",
    "5a. Fill Birthdate if known, otherwise Age at donation (whole number, 18 to 65). Age needs a Last donation date, or a Donation date on the donor's rows. The donor is saved with an unverified birthdate and confirms it in the app.",
    "6. Mobile number: 11 digits starting with 09, like 09171234567. The column is already formatted as text.",
    "7. If you paste data from another file, check it: pasting can skip the dropdown checks. The portal shows a preview before anything is saved.",
    "8. Up to 3,000 rows per file (donor rows and donation rows together).",
    "",
    "Past donations (optional)",
    "",
    "- A donor's past blood donations go in the three columns Donation date, Place and Note.",
    "- The first donation can be on the donor's own row. Put each other donation on the rows right below it, with ALL donor columns left blank.",
    "- Donation date is required on every donation row. Place and Note are optional.",
    "- The donor can be new or already in the system. The donations are added either way.",
    "- A donor with no past donations is just one row with the donation columns blank.",
    "",
    "Example:",
    "Juan | Santos | Dela Cruz | (blank) | 1990-03-05 | (blank) | Male | 09171234567 | Region IV-B (MIMAROPA) | Marinduque | Boac (Capital) | Agot | O+ | Regular | (blank) | 2026-01-10 | Boac Hospital | (blank)",
    "(15 donor columns blank) | 2025-09-02 | Blood drive | Second donation",
    "(15 donor columns blank) | 2025-05-20 | (blank) | (blank)",
  ];
  lines.forEach((line, i) => (help.getCell(`A${i + 1}`).value = line));
  help.getCell("A1").font = { bold: true, size: 14 };
  help.getCell("A13").font = { bold: true, size: 14 };
  help.getColumn(1).width = 140;

  return workbook;
};

export const downloadTemplate = async (labels) => {
  const { default: ExcelJS } = await import("exceljs");
  const buffer = await buildTemplateWorkbook(ExcelJS, labels).xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "vella-donor-import-template.xlsx";
  link.click();
  URL.revokeObjectURL(url);
};
