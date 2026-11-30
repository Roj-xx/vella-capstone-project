// The Excel template for the donor import, with dropdowns so values can be
// picked instead of typed. ExcelJS is loaded only when the template is
// downloaded. Province, City/Municipality and Barangay depend on the choice
// before them (named ranges + INDIRECT, which Excel and LibreOffice support).

import phAddresses from "../assets/data/ph_addresses.json";

const LAST_ROW = 1001; // the importer accepts up to 1,000 donors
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

// Column headings of the Donations sheet (past blood donations).
const DONATION_LABELS = ["Donor ID", "Mobile number", "Birthdate", "Donation date", "Place", "Note"];

// labels: the column headings, in order (see FIELDS in donorImport.js).
export const buildTemplateWorkbook = (ExcelJS, labels) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Donors", { views: [{ state: "frozen", ySplit: 1 }] });
  const donations = workbook.addWorksheet("Donations", { views: [{ state: "frozen", ySplit: 1 }] });
  const help = workbook.addWorksheet("Instructions");
  const lists = workbook.addWorksheet("Lists", { state: "hidden" });
  writeLists(workbook, lists);

  const column = (label) => labels.indexOf(label) + 1; // 1-based
  const letter = (label) => sheet.getColumn(column(label)).letter;
  const [E, F, G, H, I, J, K, L, M, N] = [
    "Birthdate", "Sex", "Mobile number", "Region", "Province", "City/Municipality",
    "Barangay", "Blood type", "Donor type", "Last donation date",
  ].map(letter);

  // Hidden helper columns work out which named range each row should use.
  const helper = labels.length + 2;
  const [hRegion, hProvince, hCity] = [0, 1, 2].map((i) => sheet.getColumn(helper + i).letter);
  sheet.getRow(1).values = [...labels, "", "helper: region", "helper: province", "helper: city"];
  [0, 1, 2].forEach((i) => (sheet.getColumn(helper + i).hidden = true));

  labels.forEach((label, index) => {
    const cell = sheet.getRow(1).getCell(index + 1);
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = HEADER_FILL;
    sheet.getColumn(index + 1).width = Math.max(14, label.length + 4);
  });
  [H, I, J, K].forEach((c) => (sheet.getColumn(c).width = 30));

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
    sheet.getCell(`${E}${r}`).numFmt = "yyyy-mm-dd";
    sheet.getCell(`${N}${r}`).numFmt = "yyyy-mm-dd";

    sheet.getCell(`${F}${r}`).dataValidation = listRule("Lists!$B$2:$B$4", "Sex", "Pick Male, Female or Prefer not to say.");
    sheet.getCell(`${L}${r}`).dataValidation = listRule("Lists!$C$2:$C$10", "Blood type", "Pick a blood type from the list.");
    sheet.getCell(`${M}${r}`).dataValidation = listRule("Lists!$D$2:$D$4", "Donor type", "Pick First time, Occasional or Regular.");
    sheet.getCell(`${H}${r}`).dataValidation = listRule(`Lists!$A$2:$A$${REGION_COUNT + 1}`, "Region", "Pick a region from the list.");
    sheet.getCell(`${I}${r}`).dataValidation = listRule(`INDIRECT($${hRegion}${r})`, "Province", "Pick the Region first, then a province from the list.");
    sheet.getCell(`${J}${r}`).dataValidation = listRule(`INDIRECT($${hProvince}${r})`, "City/Municipality", "Pick the Province first, then a city or municipality from the list.");
    sheet.getCell(`${K}${r}`).dataValidation = listRule(`INDIRECT($${hCity}${r})`, "Barangay", "Pick the City/Municipality first, then a barangay from the list.");

    sheet.getCell(`${E}${r}`).dataValidation = dateRule("Birthdate");
    sheet.getCell(`${N}${r}`).dataValidation = dateRule("Last donation date");

    sheet.getCell(`${G}${r}`).dataValidation = mobileRule(`${G}${r}`);

    donations.getCell(`B${r}`).numFmt = "@";
    donations.getCell(`C${r}`).numFmt = "yyyy-mm-dd";
    donations.getCell(`D${r}`).numFmt = "yyyy-mm-dd";
    donations.getCell(`A${r}`).dataValidation = {
      type: "custom",
      allowBlank: true,
      formulae: [`OR(LEN(A${r})=0,LEFT(UPPER(A${r}),3)="VL-")`],
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Donor ID",
      error: "Use the donor ID like VL-2026-0011, or leave it blank and fill Mobile number and Birthdate.",
    };
    donations.getCell(`B${r}`).dataValidation = mobileRule(`B${r}`);
    donations.getCell(`C${r}`).dataValidation = dateRule("Birthdate");
    donations.getCell(`D${r}`).dataValidation = dateRule("Donation date");
  }

  donations.getRow(1).values = DONATION_LABELS;
  DONATION_LABELS.forEach((label, index) => {
    const cell = donations.getRow(1).getCell(index + 1);
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = HEADER_FILL;
    donations.getColumn(index + 1).width = label === "Place" || label === "Note" ? 30 : 16;
  });

  const lines = [
    "How to fill in the Donors sheet",
    "",
    "1. One donor per row, starting at row 2. Do not change the column names in row 1.",
    "2. Required: every column except Middle name, Suffix and Last donation date.",
    "3. Sex, Region, Province, City/Municipality, Barangay, Blood type and Donor type are dropdowns: click the cell and pick a value.",
    "4. Pick in order: Region, then Province, then City/Municipality, then Barangay. Each list depends on the one before it.",
    "5. Birthdate and Last donation date: type a real date such as 1990-03-05 (not in the future).",
    "6. Mobile number: 11 digits starting with 09, like 09171234567. The column is already formatted as text.",
    "7. If you paste data from another file, check it: pasting can skip the dropdown checks. The portal shows a preview before anything is saved.",
    "8. Up to 1,000 donors per file.",
    "",
    "Example row:",
    "Juan | Santos | Dela Cruz | (blank) | 1990-03-05 | Male | 09171234567 | Region IV-B (MIMAROPA) | Marinduque | Boac (Capital) | Agot | O+ | First time | (blank)",
    "",
    "How to fill in the Donations sheet (past blood donations, optional)",
    "",
    "- One row per past donation, starting at row 2. Do not change the column names in row 1.",
    "- Identify the donor by Donor ID (like VL-2026-0011), or by Mobile number + Birthdate. The donor must already exist or be in the Donors sheet of the same file.",
    "- Donation date is required: a real date such as 2024-06-15 (not in the future).",
    "- Place and Note are optional.",
    "- Up to 1,000 donations per file.",
  ];
  lines.forEach((line, i) => (help.getCell(`A${i + 1}`).value = line));
  help.getCell("A1").font = { bold: true, size: 14 };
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
