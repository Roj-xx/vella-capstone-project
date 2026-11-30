import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

// Brand color used across the admin dashboard.
const RED = [200, 16, 46];
const RED_HEX = "#C8102E";

// Turn "falsy" values into a printable placeholder.
const displayValue = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);

// Maps a donor's registrationType to the same human-readable label used in the
// ManageDonors view/edit modals.
export const registrationLabel = (registrationType) => {
  if (registrationType === "app") return "Mobile Registration";
  if (registrationType === "manual") return "Manual Entry";
  if (registrationType === "linked") return "Linked";
  if (registrationType === "imported") return "Imported";
  return registrationType ? String(registrationType) : "—";
};

// Capitalizes the first letter of each word ("active" -> "Active"),
// used for status columns.
export const titleCase = (value) => {
  const str = displayValue(value);
  if (str === "—") return str;
  return str
    .split(/[\s_]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const readTimestamp = (value) => {
  if (value == null) return null;
  if (typeof value === "object") {
    if (typeof value.toDate === "function") return value.toDate();
    if (typeof value.seconds === "number")
      return new Date(value.seconds * 1000);
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (value) => {
  const date = readTimestamp(value);
  if (!date) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

// Downloads an .xlsx workbook built from header + row arrays.
export const downloadExcel = ({
  fileName,
  sheetName = "Sheet1",
  headers,
  rows,
}) => {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, fileName);
};

// Downloads a .pdf document with a branded header band and a data table.
export const downloadPdf = ({
  fileName,
  title,
  subtitle,
  headers,
  rows,
  orientation = "landscape",
}) => {
  const doc = new jsPDF({ orientation });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(RED[0], RED[1], RED[2]);
  doc.rect(0, 0, pageWidth, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(title || "Report", 14, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    subtitle || "",
    14,
    22
  );

  const generatedAt = new Date().toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  doc.text(
    `Generated: ${generatedAt}`,
    pageWidth - 14,
    22,
    { align: "right" }
  );

  doc.setTextColor(40, 40, 40);

  autoTable(doc, {
    startY: 38,
    head: [headers],
    body: rows,
    theme: "grid",
    headStyles: {
      fillColor: RED,
      textColor: 255,
      fontStyle: "bold",
      halign: "left",
    },
    alternateRowStyles: { fillColor: [250, 245, 246] },
    styles: { fontSize: 8, cellPadding: 2.5, valign: "middle" },
  });

  doc.save(fileName);
};

// Dispatches to the right generator based on the requested format.
export const downloadExport = ({
  format,
  fileName,
  sheetName,
  title,
  subtitle,
  orientation,
  headers,
  rows,
}) => {
  if (format === "excel" || format === "xlsx") {
    downloadExcel({ fileName, sheetName, headers, rows });
  } else {
    downloadPdf({
      fileName,
      title,
      subtitle,
      headers,
      rows,
      orientation,
    });
  }
};

// --- Report-period helpers (shared by the bulk record export modals) ---
export const MONTH_NAMES_TO_NUM = {
  January: "01", February: "02", March: "03", April: "04", May: "05", June: "06",
  July: "07", August: "08", September: "09", October: "10", November: "11", December: "12",
};

export const formatCustomDate = (isoDate) =>
  isoDate
    ? new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

export const buildPeriodLabel = (payload) => {
  if (payload?.period === "monthly") return `${payload.month} ${payload.year}`;
  if (payload?.period === "annually") return `${payload.reportingYear}`;
  if (payload?.period === "custom") {
    const start = formatCustomDate(payload.startDate);
    const end = formatCustomDate(payload.endDate);
    return start && end ? `${start} – ${end}` : "Custom Range";
  }
  return "";
};

// True when an ISO "YYYY-MM-DD" date falls inside the bulk export period selection.
export const dateMatchesPeriod = (isoDate, payload) => {
  if (!isoDate) return false;
  if (payload?.period === "monthly") {
    const mm = MONTH_NAMES_TO_NUM[payload.month];
    return mm && isoDate.startsWith(`${payload.year}-${mm}`);
  }
  if (payload?.period === "annually") {
    return isoDate.startsWith(`${payload.reportingYear}-`);
  }
  if (payload?.period === "custom") {
    return payload.startDate && payload.endDate
      ? isoDate >= payload.startDate && isoDate <= payload.endDate
      : false;
  }
  return true;
};

