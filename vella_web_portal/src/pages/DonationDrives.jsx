import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiPlus,
  FiSearch,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiMapPin,
  FiCalendar,
  FiUsers,
  FiCheckCircle,
  FiXCircle,
  FiImage,
  FiX,
  FiCheck,
  FiEye,
  FiDownload,
  FiAlertTriangle,
  FiClock,
} from "react-icons/fi";
import { HiAdjustmentsHorizontal as HiAdjustments } from "react-icons/hi2";
import { BiSortAlt2 } from "react-icons/bi";
import api from "../services/api";
import { downloadExport, titleCase, formatDate as exportFormatDate } from "../lib/exportUtils";

// Uploads a drive banner to Cloudinary via the banner endpoint (multipart "image").
// Returns the final stored banner URL (bannerImage) so the local drive can be kept in sync.
async function uploadDriveBanner(driveId, file) {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.put(`/donation-drives/${driveId}/banner`, formData);
  const drive = response.data?.data || response.data;
  return drive.bannerImage || drive.image || "";
}

// Month name -> "MM" for matching the ExportDriveRecords monthly period.
const MONTH_NAMES_TO_NUM = {
  January: "01", February: "02", March: "03", April: "04", May: "05", June: "06",
  July: "07", August: "08", September: "09", October: "10", November: "11", December: "12",
};

// True when a drive falls inside the bulk ExportDriveRecordsModal period selection.
const driveMatchesPeriod = (drive, payload) => {
  const date = drive.driveDate; // "YYYY-MM-DD"
  if (!date) return false;
  if (payload?.period === "monthly") {
    const mm = MONTH_NAMES_TO_NUM[payload.month];
    return mm && date.startsWith(`${payload.year}-${mm}`);
  }
  if (payload?.period === "annually") {
    return date.startsWith(`${payload.reportingYear}-`);
  }
  if (payload?.period === "custom") {
    return payload.startDate && payload.endDate
      ? date >= payload.startDate && date <= payload.endDate
      : false;
  }
  return true;
};

// --- IMPORT THE SEPARATE MODAL COMPONENTS ---
import MarkAsCompletedModal from "../components/modals/DonationDrive/MarkAsCompleted";
import RescheduleDriveModal from "../components/modals/DonationDrive/RescheduleDrive";
import CancelDriveModal from "../components/modals/DonationDrive/CancelDrive";
import CreateDonationDriveModal from "../components/modals/DonationDrive/CreateDonationDrive";
import EditDonationDriveModal from "../components/modals/DonationDrive/EditDonationDrive";
import { optimizeImage } from "../components/modals/DonationDrive/BannerTemplateGallery";
import ExportDriveRecordsModal from "../components/modals/DonationDrive/ExportDriveRecords";
import ExportDriveReportModal from "../components/modals/DonationDrive/ExportDriveReport";

// --- KPI CARD BACKGROUND IMAGES ---

// --- KPI CARD ICON IMAGES ---
import ActiveDrivesIcon from "../assets/images/Icons/ActiveDrives-Icon.png";
import AvailableSlotsIcon from "../assets/images/Icons/AvailableSlots-Icon.png";
import RegisteredDonorsIcon from "../assets/images/Icons/RegisteredDonors-Icon.png";

// --- DRIVE RECORDS: KPI CARD ICONS + PER-DRIVE MINI-STAT ICONS ---
import BloodUnitsIcon from "../assets/images/Icons/BloodUnits-Icon.png";
import RegisteredIcon from "../assets/images/Icons/RegisteredBlue-Icon.png";
import AttendedBlueIcon from "../assets/images/Icons/AttendedBlue-Icon.png";
import UnitsCollectedIcon from "../assets/images/Icons/UnitsCollected-Icon.png";
import PdfIconImg from "../assets/images/Icons/PDF-Icon.png";
import ExcelIconImg from "../assets/images/Icons/Excel-Icon.png";
import EditIcon from "../assets/images/Icons/EditBlack-Icon.png";

// --- SHARED TOAST SYSTEM (same component used in ManageDonors / DriveRecordDetails) ---
import ToastContainer from "../components/toast/ToastContainer";

// --- BRAND GRADIENT (matches the KPI-GRADIENT color stops from the design file) ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// --- DRIVE RECORDS KPI CARD GRADIENTS (from the design file's "kpi-v2" / "kpi-v3" color styles) ---
const KPI_V2_GRADIENT = "linear-gradient(135deg, #700000 0%, #CD0022 45%, #FF456D 100%)";
const KPI_V3_GRADIENT = "linear-gradient(135deg, #CE1520 0%, #F53743 50%, #FF6D77 100%)";

// --- BANNER GRADIENT (matches the "Banner-Gradient" style: transparent -> FF1B1B 2% @62% -> 9C0010 70% @94%) ---
const BANNER_GRADIENT =
  "linear-gradient(to bottom, transparent 0%, rgba(255, 27, 27, 0.02) 62%, rgba(156, 0, 16, 0.7) 94%)";

const STATUS_CONFIG = {
  upcoming: { label: "Upcoming", dot: "bg-sky-400" },
  ongoing: { label: "On-Going", dot: "bg-emerald-400" },
  completed: { label: "Completed", dot: "bg-violet-400" },
  cancelled: { label: "Cancelled", dot: "bg-rose-400" },
  full: { label: "Full Slots", dot: "bg-orange-400" },
  rescheduled: { label: "Rescheduled", dot: "bg-blue-400" },
};

// A drive's status determines which tab it lives under: still-actionable statuses
// show up in "Active Drives", while finished/closed-out ones move to "Drive Records".
const ACTIVE_STATUSES = ["upcoming", "full", "ongoing", "rescheduled"];
const RECORD_STATUSES = ["completed", "cancelled"];

const DRIVES_PER_PAGE = 3;


// --- KPI STAT CARD ---
const StatCard = ({ iconSrc, label, tag, value, description, gradient = RED_GRADIENT }) => (
  <div
    className="relative rounded-2xl overflow-hidden bg-center p-5 flex flex-col justify-between text-white min-h-[168px] box-border shadow-sm transition-all duration-300 ease-out will-change-transform hover:scale-[1.03] hover:shadow-[0_0_35px_-5px_rgba(203,0,29,0.55)]"
    style={{ background: gradient }}
  >
    {/* Two water-droplet ripple clusters give every card its motion — no static background
        photos anymore; colors come from the gradient prop instead. */}
    <div className="absolute -right-14 -top-14 w-56 h-56 pointer-events-none">
      <span
        className="absolute inset-0 m-auto w-16 h-16 rounded-full border-2 border-white/45 animate-ping"
        style={{ animationDuration: "5s" }}
      />
      <span
        className="absolute inset-0 m-auto w-28 h-28 rounded-full border-2 border-white/32 animate-ping"
        style={{ animationDuration: "5s", animationDelay: "1.6s" }}
      />
      <span
        className="absolute inset-0 m-auto w-44 h-44 rounded-full border-2 border-white/22 animate-ping"
        style={{ animationDuration: "5s", animationDelay: "3.2s" }}
      />
    </div>
    <div className="absolute -left-14 -bottom-14 w-56 h-56 pointer-events-none">
      <span
        className="absolute inset-0 m-auto w-16 h-16 rounded-full border-2 border-white/45 animate-ping"
        style={{ animationDuration: "5s", animationDelay: "0.8s" }}
      />
      <span
        className="absolute inset-0 m-auto w-28 h-28 rounded-full border-2 border-white/32 animate-ping"
        style={{ animationDuration: "5s", animationDelay: "2.4s" }}
      />
      <span
        className="absolute inset-0 m-auto w-44 h-44 rounded-full border-2 border-white/22 animate-ping"
        style={{ animationDuration: "5s", animationDelay: "4s" }}
      />
    </div>
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-2 h-2 rounded-full bg-white shrink-0" />
        <span className="text-[11px] font-black uppercase tracking-widest text-white/90 truncate">
          {label}
        </span>
      </div>
      {tag && (
        <span className="shrink-0 text-[10px] font-bold bg-white/15 backdrop-blur-sm border border-white/25 rounded-full px-2.5 py-1">
          {tag}
        </span>
      )}
    </div>

    <div className="flex items-center gap-3 mt-3">
      <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0">
        <img src={iconSrc} alt="" className="w-6 h-6 object-contain" />
      </div>
      <span className="text-4xl font-black tracking-tight">{value}</span>
    </div>

    <p className="text-xs text-white/80 leading-relaxed mt-3">{description}</p>
  </div>
);

// --- STATUS BADGE OVERLAID ON THE DRIVE PHOTO ---
const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.upcoming;
  return (
    <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold text-white bg-white/15 backdrop-blur-sm border border-white/25">
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
};

// --- MANAGE STATUS DROPDOWN MENU ---
const ManageStatusMenu = ({ onMarkCompleted, onPostpone, onCancel }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 8 }}
    className="absolute bottom-full right-0 mb-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 p-1.5"
  >
    <div className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
      Manage Drives Status
    </div>
    <button
      onClick={onMarkCompleted}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
    >
      <FiCheckCircle className="w-4 h-4 text-emerald-500" />
      Mark as Completed
    </button>
    <button
      onClick={onPostpone}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
    >
      <FiCalendar className="w-4 h-4 text-slate-400" />
      Postpone / Reschedule
    </button>
    <button
      onClick={onCancel}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm font-bold text-[#C8102E] hover:bg-red-50 transition-colors cursor-pointer"
    >
      <FiXCircle className="w-4 h-4" />
      Cancel Donation Drive
    </button>
  </motion.div>
);

// --- SINGLE DRIVE CARD ---
const DriveCard = ({ drive, isMenuOpen, onToggleMenu, onManageDrive, onEdit, onMarkCompleted, onPostpone, onCancel }) => {
  const percent = drive.targetDonors
    ? Math.round((drive.registeredCount / drive.targetDonors) * 100)
    : 0;
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col transition-all duration-300 ease-out will-change-transform hover:scale-[1.02] hover:shadow-[0_0_28px_-6px_rgba(203,0,29,0.4)]">
      {/* Photo */}
      <div className="relative h-32 bg-gradient-to-br from-slate-100 to-slate-200">
        {drive.bannerImage ? (
          <img src={drive.bannerImage} alt={drive.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <FiImage className="w-8 h-8" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-20 pointer-events-none" style={{ background: BANNER_GRADIENT }} />
        <StatusBadge status={drive.status} />
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-base font-black text-slate-800 tracking-tight">{drive.title}</h3>

        <div className="mt-2.5 space-y-1">
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <FiMapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-bold text-slate-700">{drive.municipality}</span>
            <span className="text-slate-400">- {drive.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <FiCalendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {drive.driveDate} • {drive.startTime} - {drive.endTime}
          </div>
        </div>

        <div className="border-t border-slate-100 mt-3 pt-3">
          <div className="flex items-center justify-between text-sm font-bold text-slate-700 mb-2">
            <span className="flex items-center gap-1.5">
              <FiUsers className="w-3.5 h-3.5 text-slate-400" />
              {drive.registeredCount} / {drive.targetDonors}
            </span>
            <span>{percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${percent}%`, background: RED_GRADIENT }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 mt-3 relative">
          <button
            onClick={onManageDrive}
            style={{ background: RED_GRADIENT, borderRadius: "100px" }}
            className="flex-1 min-w-0 px-3.5 py-2 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
          >
            Manage Drive <FiChevronRight className="w-3.5 h-4 shrink-0" />
          </button>

          <div className="relative shrink-0">
            <button
              onClick={onToggleMenu}
              className={`px-2.5 py-2 border rounded-full text-xs font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                isMenuOpen
                  ? "border-[#C8102E] text-[#C8102E] bg-red-50/40"
                  : "border-slate-200 text-slate-600 bg-white hover:bg-slate-50"
              }`}
            >
              Status
              <FiChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${isMenuOpen ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence>
              {isMenuOpen && (
                <ManageStatusMenu
                  onMarkCompleted={onMarkCompleted}
                  onPostpone={onPostpone}
                  onCancel={onCancel}
                />
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={onEdit}
            className="shrink-0 px-2.5 py-2 border border-slate-200 rounded-full text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
          >
            <img src={EditIcon} alt="" className="w-3.5 h-3.5 shrink-0 object-contain" />
            Edit
          </button>
        </div>
      </div>
    </div>
  );
};

// --- SMALL LABELED STAT USED INSIDE A RECORD CARD (Registered / Attended / Units Collected / Deferred) ---
const RecordMiniStat = ({ icon: Icon, iconSrc, value, label, tone }) => {
  const TONES = {
    blue: "bg-blue-50 text-blue-600",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TONES[tone]}`}>
        {iconSrc ? <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain" /> : <Icon className="w-3.5 h-3.5" />}
      </div>
      <span className="text-lg font-black text-slate-800 leading-none">{value ?? "—"}</span>
      <span className="text-[11px] font-semibold text-slate-400">{label}</span>
    </div>
  );
};

// --- SINGLE DRIVE RECORD CARD (completed drives show outcome stats + actions; cancelled drives show neither) ---
const DriveRecordCard = ({ record, onViewDetails, onExportReport }) => {
  const isCancelled = record.status === "cancelled";
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col sm:flex-row">
      {/* Photo */}
      <div className="relative w-full sm:w-56 h-40 sm:h-auto shrink-0 bg-gradient-to-br from-slate-100 to-slate-200">
        {record.bannerImage ? (
          <img src={record.bannerImage} alt={record.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <FiImage className="w-8 h-8" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none" style={{ background: BANNER_GRADIENT }} />
        <span
          className={`absolute bottom-3 right-3 inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold text-white bg-white/15 backdrop-blur-sm border border-white/25`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isCancelled ? "bg-rose-400" : "bg-violet-400"}`} />
          {isCancelled ? "Cancelled" : "Completed"}
        </span>
      </div>

      {/* Middle content */}
      <div className="flex-1 min-w-0 p-4 flex flex-col justify-between">
        <div>
          <h3 className="text-base font-black text-slate-800 tracking-tight">{record.title}</h3>
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
              <FiMapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-bold text-slate-700">{record.municipality}</span>
              <span className="text-slate-400">· {record.venue}</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <FiCalendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {record.driveDate}
              </span>
              <span className="flex items-center gap-1.5">
                <FiClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {record.startTime} - {record.endTime}
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 mt-3 pt-3">
          {isCancelled ? (
            <p className="text-sm italic text-slate-400 font-medium">No outcome data available for cancelled drives.</p>
          ) : (
            <div className="flex items-center gap-6">
              <RecordMiniStat iconSrc={RegisteredIcon} value={record.registeredCount} label="Registered" tone="blue" />
              <RecordMiniStat iconSrc={AttendedBlueIcon} value={record.attendanceCount} label="Attended" tone="sky" />
              <RecordMiniStat iconSrc={UnitsCollectedIcon} value={record.successfulDonationCount} label="Units Collected" tone="emerald" />
              <RecordMiniStat icon={FiAlertTriangle} value={record.deferred} label="Deferred" tone="amber" />
            </div>
          )}
        </div>
      </div>

      {/* Right-hand actions column */}
      <div className="shrink-0 flex sm:flex-col items-start sm:items-end justify-between gap-3 p-4 sm:w-48">
        <span className="text-[11px] font-bold px-3 py-1 rounded-full border border-slate-200 text-slate-400 bg-slate-50/60 whitespace-nowrap">
          {isCancelled ? "Cancelled" : "Archived Record"}
        </span>

        {isCancelled ? (
          <span className="text-sm text-slate-400 font-medium sm:text-right">No report available.</span>
        ) : (
          <div className="flex sm:flex-col gap-2 w-full sm:items-stretch">
            <button
              onClick={() => onViewDetails(record)}
              style={{ background: RED_GRADIENT, borderRadius: "100px" }}
              className="px-4 py-2 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <FiEye className="w-3.5 h-3.5" /> View Details
            </button>
            <button
              onClick={() => onExportReport(record)}
              className="px-4 py-2 border border-[#C8102E] rounded-full text-xs font-bold text-[#C8102E] bg-white hover:bg-red-50/40 flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <FiDownload className="w-3.5 h-3.5" /> Export Report
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- MONTH/DAY GROUP LABEL WITHIN AN EXPANDED YEAR ---
const RecordMonthLabel = ({ date }) => {
  const [month, day] = date.split(" ");
  return (
    <div className="flex items-center gap-2 relative">
      <span className="absolute -left-[27px] w-2.5 h-2.5 rounded-full border-2 border-[#C8102E] bg-white shrink-0" />
      <span className="text-xs font-black uppercase tracking-widest text-slate-400">
        {month.replace(",", "").toUpperCase()} <span className="text-slate-700">{day.replace(",", "")}</span>
      </span>
    </div>
  );
};

// --- YEAR-GROUPED ACCORDION TIMELINE FOR THE "DRIVE RECORDS" TAB ---
const DriveRecordsTimeline = ({ records, onViewDetails, onExportReport }) => {
  const grouped = records.reduce((acc, r) => {
    const year = r.driveDate?.split("-")[0];
    (acc[year] = acc[year] || []).push(r);
    return acc;
  }, {});
  const years = Object.keys(grouped).sort((a, b) => b - a);
  const [expandedYear, setExpandedYear] = useState(years[0] || null);

  if (years.length === 0) {
    return <div className="py-16 text-center text-sm text-slate-400 font-medium">No drive records match your search.</div>;
  }

  return (
    <div className="space-y-2">
      {years.map((year, idx) => {
        const yearRecords = grouped[year];
        const isExpanded = expandedYear === year;
        const isMostRecentYear = idx === 0;
        const completedCount = yearRecords.filter((r) => r.status === "completed").length;
        const totalAttended = yearRecords.reduce((sum, r) => sum + (r.attendanceCount || 0), 0);
        const totalUnits = yearRecords.reduce((sum, r) => sum + (r.successfulDonationCount || 0), 0);

        return (
          <div key={year} className="relative pl-16">
            {/* Rail: year node + connecting line */}
            <div className="absolute left-0 top-0 bottom-0 flex flex-col items-center w-10">
              <span
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${
                  isExpanded ? "text-white shadow-md" : "bg-slate-100 text-slate-400"
                }`}
                style={isExpanded ? { background: RED_GRADIENT } : undefined}
              >
                {year.slice(-2)}
              </span>
              {(isExpanded || idx < years.length - 1) && (
                <div className={`w-0.5 flex-1 mt-1 ${isExpanded ? "bg-[#C8102E]" : "bg-slate-200"}`} />
              )}
            </div>

            {/* Year header row (click to expand/collapse) */}
            <button
              onClick={() => setExpandedYear(isExpanded ? null : year)}
              className="w-full flex items-center gap-3 py-2 text-left cursor-pointer group"
            >
              <FiChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${isExpanded ? "" : "-rotate-90"}`}
              />
              <span className="text-2xl font-black text-slate-800 tracking-tight group-hover:text-[#C8102E] transition-colors">
                {year}
              </span>
              <span className="text-sm text-slate-400 font-semibold">
                {isMostRecentYear ? `${completedCount} Completed Drives` : `${yearRecords.length} records`}
              </span>
              <span className="hidden sm:inline-flex items-center gap-2 ml-2">
                <span className="text-[11px] font-bold bg-rose-50 text-rose-600 rounded-full px-2.5 py-1">
                  {totalAttended} Donor Participations
                </span>
                <span className="text-[11px] font-bold bg-indigo-50 text-indigo-600 rounded-full px-2.5 py-1">
                  {totalUnits} Blood Units Collected
                </span>
              </span>
            </button>

            {/* Expanded drive list, grouped by month/day marker */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-5 pb-6 pt-2">
                    {yearRecords.map((record) => (
                      <div key={record.driveId} className="space-y-2.5 relative">
                        <RecordMonthLabel
                          date={new Date(`${record.driveDate}T00:00:00`).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        />
                        <DriveRecordCard record={record} onViewDetails={onViewDetails} onExportReport={onExportReport} />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};

export default function DonationDrives() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "records" ? "records" : "active";
  const setActiveTab = (tab) => {
    setSearchParams(tab === "records" ? { tab: "records" } : {}, { replace: true });
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDonationDrives = async () => {
      try {
        const response = await api.get("/donation-drives");

        if (response.data?.success) {
          const drivesData = response.data.data || [];

          const deferredEntries = await Promise.all(
            drivesData.map(async (drive) => {
              try {
                const donationRes = await api.get(
                  `/donation-drives/${drive.driveId}/donation-records`
                );

                const records = donationRes.data?.data || [];
                const deferredCount = records.filter(
                  (record) => record.bloodStatus === "deferred"
                ).length;

                return [drive.driveId, deferredCount];
              } catch (error) {
                console.error(
                  `Failed to fetch donation records for ${drive.driveId}:`,
                  error
                );
                return [drive.driveId, 0];
              }
            })
          );

          const deferredMap = Object.fromEntries(deferredEntries);

          setDrives(
            drivesData.map((drive) => ({
              ...drive,
              deferred: deferredMap[drive.driveId] || 0,
            }))
          );
        }
      } catch (error) {
        console.error("Failed to fetch donation drives:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDonationDrives();
  }, []);

  const [page, setPage] = useState(0);
  const [showAllActive, setShowAllActive] = useState(false); // toggled by "View All Active Drives"
  const [openMenuId, setOpenMenuId] = useState(null);

  // --- MODAL CONTROL STATE ---
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isExportRecordsModalOpen, setIsExportRecordsModalOpen] = useState(false);
  const [exportReportTarget, setExportReportTarget] = useState(null); // record whose "Export Report" modal is open
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState(null);

  // --- EXPORT PROGRESS TOAST + SHARED TOAST SYSTEM (same pattern as DriveRecordDetails.jsx) ---
  const [exportToast, setExportToast] = useState(null); // { format, fileName, progress, runId } — local "Exporting..." progress card
  const [toasts, setToasts] = useState([]); // fed into the shared ToastContainer for the final success toast
  const exportRunIdRef = useRef(0);
  const exportIntervalRef = useRef(null); // holds the ONE active progress interval, if any

  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));


  const pushToast = (toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => dismissToast(id), 4000);
  };

  const startExportToast = (format, fileNameWithoutExt) => {
    if (exportIntervalRef.current) {
      clearInterval(exportIntervalRef.current);
      exportIntervalRef.current = null;
    }
    const ext = format === "pdf" ? "pdf" : "xlsx";
    exportRunIdRef.current += 1;
    const runId = exportRunIdRef.current;
    const fileName = `${fileNameWithoutExt}.${ext}`;
    let progress = 0;
    setExportToast({ format, fileName, progress, runId });

    exportIntervalRef.current = setInterval(() => {
      progress += Math.random() * 18 + 8;
      if (progress >= 100) {
        clearInterval(exportIntervalRef.current);
        exportIntervalRef.current = null;
        setExportToast(null);
        pushToast({ type: "success", title: "Export Complete", message: `${fileName} has been downloaded.` });
      } else {
        setExportToast({ format, fileName, progress, runId });
      }
    }, 350);
  };

  // Clear any in-flight export interval if the page unmounts mid-export
  useEffect(() => {
    return () => {
      if (exportIntervalRef.current) clearInterval(exportIntervalRef.current);
    };
  }, []);

  // Turns ExportDriveRecordsModal's payload into a human-readable period label —
  // "August 2026" for monthly, "2026" for annually, "Aug 1 – Aug 20, 2026" for custom range.
  const formatCustomDate = (isoDate) =>
    isoDate
      ? new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "";
  const buildPeriodLabel = (payload) => {
    if (payload?.period === "monthly") return `${payload.month} ${payload.year}`;
    if (payload?.period === "annually") return `${payload.reportingYear}`;
    if (payload?.period === "custom") {
      const start = formatCustomDate(payload.startDate);
      const end = formatCustomDate(payload.endDate);
      return start && end ? `${start} – ${end}` : "Custom Range";
    }
    return "";
  };

  // --- FILTER SYSTEM STATE ---
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterStep, setFilterStep] = useState("menu"); 
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedMunicipality, setSelectedMunicipality] = useState(null);
  const [selectedYear, setSelectedYear] = useState(null);
  const filterRef = useRef(null);

  // --- SORT SYSTEM STATE ---
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [activeSort, setActiveSort] = useState("newest"); 
  const sortRef = useRef(null);

  // Close either flyout when clicking outside of it
  useEffect(() => {
    function handleClickOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setIsFilterOpen(false);
        setFilterStep("menu");
      }
      if (sortRef.current && !sortRef.current.contains(event.target)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const ALL_MUNICIPALITIES = ["Boac", "Mogpog", "Sta. Cruz", "Gasan", "Buenavista", "Torrijos"];

  const municipalityOptions = Array.from(new Set(drives.map((d) => d.municipality).filter(Boolean))).sort();
  // Only years that actually have drive records, newest first — Drive Records tab only,
  // since Active Drives doesn't have a completed-date to filter by.
  const yearOptions = Array.from(
    new Set(
      drives
        .map((r) => r.driveDate?.match(/\d{4}/)?.[0])
        .filter(Boolean)
    )
  ).sort((a, b) => b - a);
  const sortOptions = [
    { id: "newest", label: "Newest First" },
    { id: "oldest", label: "Oldest First" },
  ];

  const hasActiveFilters = Boolean(selectedStatus || selectedMunicipality || (activeTab === "records" && selectedYear));
  const clearAllFilters = () => {
    setSelectedStatus(null);
    setSelectedMunicipality(null);
    setSelectedYear(null);
    setFilterStep("menu");
  };

  const activeStatusGroup = activeTab === "active" ? ACTIVE_STATUSES : RECORD_STATUSES;
  // "full" is a real drive status (still shown in the Active Drives grid) but isn't offered as
  // a filter option — a full drive isn't something you'd deliberately filter down to.
  const statusFilterOptions = activeTab === "active" ? ["upcoming", "ongoing", "rescheduled"] : RECORD_STATUSES;

  const filteredDrives = drives
    .filter((d) => activeStatusGroup.includes(d.status))
    .filter((d) => (d.title || "").toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((d) => !selectedStatus || d.status === selectedStatus)
    .filter((d) => !selectedMunicipality || d.municipality === selectedMunicipality)
    .sort((a, b) => {
      switch (activeSort) {
        case "oldest":
          return new Date(a.driveDate) - new Date(b.driveDate);
        case "newest":
        default:
          return new Date(b.driveDate) - new Date(a.driveDate);
      }
    });

  const filteredRecords = drives
    .filter((r) => RECORD_STATUSES.includes(r.status))
    .filter((r) => (r.title || "").toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((r) => !selectedStatus || r.status === selectedStatus)
    .filter((r) => !selectedMunicipality || r.municipality === selectedMunicipality)
    .filter((r) => !selectedYear || r.driveDate?.match(/\d{4}/)?.[0] === selectedYear);

  const activeDrivesCount = drives.filter((d) => ACTIVE_STATUSES.includes(d.status)).length;
  const driveRecordsCount = drives.length;

  // KPI totals for the Drive Records tab — computed from the most recent year in the dataset,
  // matching the "...for the selected year" copy on each card (the most recent year is the
  // one expanded by default in the timeline below).
  const recordsMostRecentYear = drives.reduce((latest, r) => {
    const y = r.driveDate?.split("-")[0];
    return !latest || y > latest ? y : latest;
  }, null);
  const recordsThisYear = drives.filter(
    (r) => r.driveDate?.startsWith(recordsMostRecentYear)
  );
  const completedDrivesThisYear = recordsThisYear.filter((r) => r.status === "completed").length;
  const attendedThisYear = recordsThisYear
    .filter((r) => r.status === "completed")
    .reduce((sum, r) => sum + (r.attendanceCount || 0), 0);
  const unitsCollectedThisYear = recordsThisYear
    .filter((r) => r.status === "completed")
    .reduce((sum, r) => sum + (r.successfulDonationCount || 0), 0);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, selectedStatus, selectedMunicipality, selectedYear, activeSort, activeTab]);

  useEffect(() => {
    if (selectedStatus && !activeStatusGroup.includes(selectedStatus)) {
      setSelectedStatus(null);
    }
    // Year filtering only applies to Drive Records (Active Drives has no completed date)
    if (activeTab === "active" && selectedYear) {
      setSelectedYear(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredDrives.length / DRIVES_PER_PAGE));
  const visibleDrives = showAllActive
    ? filteredDrives
    : filteredDrives.slice(page * DRIVES_PER_PAGE, page * DRIVES_PER_PAGE + DRIVES_PER_PAGE);
  const goToPage = (next) => setPage((prev) => Math.max(0, Math.min(totalPages - 1, prev + next)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 font-['Google_Sans',_sans-serif] max-w-[1600px] mx-auto p-1"
    >
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800">
            {activeTab === "records" ? "Drive Records" : "Donation Drives"}
          </h1>
          <p className="text-slate-400 text-sm mt-0.5 font-medium">
            {activeTab === "records"
              ? "View all completed donation drives and their outcomes."
              : "Create, organize, and monitor blood donation drives"}
          </p>
        </div>
        {activeTab === "records" ? (
          <button
            onClick={() => setIsExportRecordsModalOpen(true)}
            style={{ background: RED_GRADIENT, borderRadius: "100px" }}
            className="px-5 py-2.5 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <FiDownload className="text-base" /> Export Drive Records
          </button>
        ) : (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            style={{ background: RED_GRADIENT, borderRadius: "100px" }}
            className="px-5 py-2.5 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <FiPlus className="text-base" /> Create Donation Drive
          </button>
        )}
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {activeTab === "records" ? (
          <>
            <StatCard
              iconSrc={ActiveDrivesIcon}
              label="Completed Donation Drives"
              tag="Completed"
              value={completedDrivesThisYear}
              description="Total donation drives successfully completed during the selected year."
              gradient={KPI_V2_GRADIENT}
            />
            <StatCard
              iconSrc={AvailableSlotsIcon}
              label="Attended Participants"
              tag="Attended"
              value={attendedThisYear}
              description="Total participants who attended completed donation drives during the selected year."
              gradient={KPI_V3_GRADIENT}
            />
            <StatCard
              iconSrc={BloodUnitsIcon}
              label="Blood Units Collected"
              tag="Collected"
              value={unitsCollectedThisYear}
              description="Total blood units successfully collected during completed donation drives for the selected year."
              gradient={KPI_V3_GRADIENT}
            />
          </>
        ) : (
          <>
            <StatCard
              gradient={KPI_V2_GRADIENT}
              iconSrc={ActiveDrivesIcon}
              label="Total Active Drives"
              tag="Active"
              value={activeDrivesCount}
              description="Blood donation drives that are currently active and accepting donor registrations across the system."
            />
            <StatCard
              gradient={KPI_V3_GRADIENT}
              iconSrc={AvailableSlotsIcon}
              label="Total Available Slots"
              tag="Available"
              value={drives
                .filter((d) => ACTIVE_STATUSES.includes(d.status))
                .reduce((sum, d) => sum + Math.max((d.targetDonors || 0) - (d.registeredCount || 0), 0), 0)}
              description="Remaining participant slots available across all active blood donation drives for registration."
            />
            <StatCard
              gradient={KPI_V3_GRADIENT}
              iconSrc={RegisteredDonorsIcon}
              label="Registered Donors"
              tag="Registered"
              value={drives
              .filter((d) => ACTIVE_STATUSES.includes(d.status))
              .reduce((sum, d) => sum + (d.registeredCount || 0), 0)}
              description="Donors currently registered to participate in ongoing and upcoming donation drives."
            />
          </>
        )}
      </div>

      {/* TABS + SEARCH/FILTER/SORT */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="flex items-center gap-1 bg-white rounded-full p-1 border border-slate-100 shadow-sm w-fit">
          <button
            onClick={() => setActiveTab("active")}
            className={`relative px-4 py-1.5 rounded-full transition-colors duration-200 cursor-pointer select-none outline-none whitespace-nowrap text-xs ${
              activeTab === "active" ? "text-white font-bold" : "text-slate-500 hover:text-slate-900 font-semibold"
            }`}
          >
            {activeTab === "active" && (
              <motion.div
                layoutId="driveTabPill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                style={{ background: RED_GRADIENT }}
                className="absolute inset-0 rounded-full z-0"
              />
            )}
            <span className="relative z-10">Active Drives ({activeDrivesCount})</span>
          </button>
          <button
            onClick={() => setActiveTab("records")}
            className={`relative px-4 py-1.5 rounded-full transition-colors duration-200 cursor-pointer select-none outline-none whitespace-nowrap text-xs ${
              activeTab === "records" ? "text-white font-bold" : "text-slate-500 hover:text-slate-900 font-semibold"
            }`}
          >
            {activeTab === "records" && (
              <motion.div
                layoutId="driveTabPill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                style={{ background: RED_GRADIENT }}
                className="absolute inset-0 rounded-full z-0"
              />
            )}
            <span className="relative z-10">Drive Records</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-center w-full lg:w-auto">
          <div className="relative w-full sm:w-72">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Drives"
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200/80 rounded-full text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium"
            />
          </div>

          {/* --- FILTERS BUTTON + FLYOUT --- */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setIsFilterOpen((o) => !o);
                setIsSortOpen(false);
                setFilterStep("menu");
              }}
              className={`h-11 px-4 border rounded-full text-sm font-semibold flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-600 transition-all cursor-pointer whitespace-nowrap ${
                isFilterOpen || hasActiveFilters ? "border-[#870013] ring-2 ring-[#870013]/10" : "border-slate-200"
              }`}
            >
              <HiAdjustments className={`text-lg ${isFilterOpen || hasActiveFilters ? "text-[#870013]" : "text-slate-400"}`} />
              Filters
              <FiChevronDown className={`text-xs transition-transform duration-200 ${isFilterOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {isFilterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 top-full mt-2 w-[240px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden font-medium text-slate-700"
                >
                  {/* STEP: ROOT FILTER MENU */}
                  {filterStep === "menu" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-3 py-2 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
                          <HiAdjustments className="text-base text-slate-400" /> Filter by
                        </span>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>

                      {hasActiveFilters && (
                        <button
                          onClick={clearAllFilters}
                          className="mx-3 mb-1 text-left text-xs font-bold text-[#C8102E] hover:underline cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}

                      <button
                        onClick={() => setFilterStep("status")}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                      >
                        <span className={`flex items-center gap-2 ${selectedStatus ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                          <FiClock className="text-sm text-slate-400 shrink-0" /> Status
                        </span>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {selectedStatus && (
                            <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                              {STATUS_CONFIG[selectedStatus]?.label}
                            </span>
                          )}
                          <FiChevronRight className="text-sm text-slate-300" />
                        </div>
                      </button>

                      <button
                        onClick={() => setFilterStep("municipality")}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                      >
                        <span className={`flex items-center gap-2 ${selectedMunicipality ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                          <FiMapPin className="text-sm text-slate-400 shrink-0" /> Municipality
                        </span>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {selectedMunicipality && (
                            <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                              {selectedMunicipality}
                            </span>
                          )}
                          <FiChevronRight className="text-sm text-slate-300" />
                        </div>
                      </button>

                      {activeTab === "records" && (
                        <button
                          onClick={() => setFilterStep("year")}
                          className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                        >
                          <span className={`flex items-center gap-2 ${selectedYear ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                            <FiCalendar className="text-sm text-slate-400 shrink-0" /> Year
                          </span>
                          <div className="flex items-center gap-1.5 text-slate-400">
                            {selectedYear && (
                              <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                                {selectedYear}
                              </span>
                            )}
                            <FiChevronRight className="text-sm text-slate-300" />
                          </div>
                        </button>
                      )}
                    </div>
                  )}

                  {/* STEP: STATUS SUB-SELECTOR */}
                  {filterStep === "status" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Status
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {Object.entries(STATUS_CONFIG)
                        .filter(([key]) => statusFilterOptions.includes(key))
                        .map(([key, cfg]) => {
                          const isSelected = selectedStatus === key;
                          return (
                            <button
                              key={key}
                              onClick={() => {
                                setSelectedStatus(isSelected ? null : key);
                                setFilterStep("menu");
                              }}
                              className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                                ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                            >
                              {cfg.label}
                              {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                            </button>
                          );
                        })}
                    </div>
                  )}

                  {/* STEP: MUNICIPALITY SUB-SELECTOR */}
                  {filterStep === "municipality" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Municipality
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {municipalityOptions.map((loc) => {
                        const isSelected = selectedMunicipality === loc;
                        return (
                          <button
                            key={loc}
                            onClick={() => {
                              setSelectedMunicipality(isSelected ? null : loc);
                              setFilterStep("menu");
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {loc}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: YEAR SUB-SELECTOR (Drive Records only) */}
                  {filterStep === "year" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Year
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {yearOptions.map((year) => {
                        const isSelected = selectedYear === year;
                        return (
                          <button
                            key={year}
                            onClick={() => {
                              setSelectedYear(isSelected ? null : year);
                              setFilterStep("menu");
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {year}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* --- SORT BY BUTTON + FLYOUT --- */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setIsSortOpen((o) => !o);
                setIsFilterOpen(false);
              }}
              className="h-11 px-4 border border-slate-200 rounded-full text-sm font-semibold flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-600 transition-all cursor-pointer whitespace-nowrap"
            >
              <BiSortAlt2 className="text-lg text-slate-400" />
              Sort by
              <FiChevronDown className={`text-xs transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {isSortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 top-full mt-2 w-[200px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 flex flex-col font-medium text-slate-700"
                >
                  <div className="px-3 py-2 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
                      <BiSortAlt2 className="text-base text-slate-400" /> Sort by
                    </span>
                    <button
                      onClick={() => setIsSortOpen(false)}
                      className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                    >
                      <FiX className="text-base" />
                    </button>
                  </div>
                  {sortOptions.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => {
                        setActiveSort(option.id);
                        setIsSortOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors
                        ${activeSort === option.id ? "bg-red-50/60 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                    >
                      {option.label}
                      {activeSort === option.id && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {activeTab === "active" ? (
        <>
          {/* CAROUSEL NAV */}
          <div className="flex items-center justify-between mt-2">
            {showAllActive ? (
              <p className="text-sm font-semibold text-slate-400">
                Showing all {filteredDrives.length} active drive{filteredDrives.length === 1 ? "" : "s"}
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(-1)}
                  disabled={page === 0}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <FiChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => goToPage(1)}
                  disabled={page === totalPages - 1}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <FiChevronRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 ml-1">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setPage(i)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        i === page ? "w-5 bg-[#C8102E]" : "w-1.5 bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setShowAllActive((prev) => !prev);
                setPage(0);
              }}
              className="text-sm font-bold text-[#C8102E] hover:text-[#870013] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              {showAllActive ? "Show Less" : "View All Active Drives"}
              <FiChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${showAllActive ? "rotate-90" : ""}`} />
            </button>
          </div>

          {/* DRIVE CARDS GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleDrives.length > 0 ? (
              visibleDrives.map((drive) => (
                <DriveCard
                  key={drive.driveId}
                  drive={drive}
                  isMenuOpen={openMenuId === drive.driveId}
                  onToggleMenu={() => setOpenMenuId((prev) => (prev === drive.driveId ? null : drive.driveId))}
                  onManageDrive={() => navigate(`/system-user/drives/${drive.driveId}/manage`)}
                  onEdit={() => {
                    setSelectedDrive(drive);
                    setIsEditModalOpen(true);
                  }}
                  onMarkCompleted={() => {
                    setOpenMenuId(null);
                    setSelectedDrive(drive);
                    setIsCompleteModalOpen(true);
                  }}
                  onPostpone={() => {
                    setOpenMenuId(null);
                    setSelectedDrive(drive);
                    setIsRescheduleModalOpen(true);
                  }}
                  onCancel={() => {
                    setOpenMenuId(null);
                    setSelectedDrive(drive);
                    setIsCancelModalOpen(true);
                  }}
                />
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-sm text-slate-400 font-medium">
                No drives match your search.
              </div>
            )}
          </div>
        </>
      ) : (
        /* --- DRIVE RECORDS TIMELINE (year-grouped accordion) --- */
        <DriveRecordsTimeline
          records={filteredRecords}
          onViewDetails={(record) => navigate(`/system-user/drives/records/${record.driveId}`, { state: { record } })}
          onExportReport={(record) => setExportReportTarget(record)}
        />
      )}

      {/* --- MARK AS COMPLETED MODAL --- */}
      <MarkAsCompletedModal
        isOpen={isCompleteModalOpen}
        onClose={() => setIsCompleteModalOpen(false)}
        onConfirm={async () => {
          try {
            await api.patch(`/donation-drives/${selectedDrive.driveId}/complete`);

            setDrives((prev) =>
              prev.map((d) =>
                d.driveId === selectedDrive.driveId
                  ? { ...d, status: "completed" }
                  : d
              )
            );

            setIsCompleteModalOpen(false);
            setOpenMenuId(null);

            pushToast({
              variant: "success",
              title: "Drive Marked as Completed",
              message: `${selectedDrive.title} has been marked as completed.`,
            });
          } catch (error) {
            console.error("Failed to mark drive as completed:", error);
            pushToast({
              variant: "error",
              title: "Update Failed",
              message: "Unable to mark the drive as completed.",
            });
          }
        }}
      />

      {/* --- RESCHEDULE DRIVE MODAL --- */}
      <RescheduleDriveModal
        isOpen={isRescheduleModalOpen}
        onClose={() => setIsRescheduleModalOpen(false)}
        driveName={selectedDrive?.title}
        onSave={async (formData) => {
          try {
            await api.patch(
              `/donation-drives/${selectedDrive.driveId}/postpone`,
              {
                driveDate: formData.newDate,
                startTime: formData.startTime,
                endTime: formData.endTime,
              }
            );

            setDrives((prev) =>
              prev.map((d) =>
                d.driveId === selectedDrive.driveId
                  ? {
                      ...d,
                      status: "rescheduled",
                      driveDate: formData.newDate,
                      startTime: formData.startTime,
                      endTime: formData.endTime,
                    }
                  : d
              )
            );

            setIsRescheduleModalOpen(false);

            pushToast({
              variant: "warning",
              icon: "calendar",
              title: "Drive Rescheduled",
              message: `${selectedDrive.title} has been rescheduled.`,
            });
          } catch (error) {
            console.error(
              "Failed to reschedule drive:",
              error.response?.data || error
            );

            pushToast({
              variant: "error",
              title: "Reschedule Failed",
              message: "Unable to reschedule the donation drive.",
            });
          }
        }}
      />

      {/* --- CANCEL DONATION DRIVE MODAL --- */}
      <CancelDriveModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={async ({ remarks }) => {
          try {
            await api.patch(
              `/donation-drives/${selectedDrive.driveId}/cancel`,
              { remarks }
            );

            setDrives((prev) =>
              prev.map((d) =>
                d.driveId === selectedDrive.driveId
                  ? { ...d, status: "cancelled" }
                  : d
              )
            );

            setIsCancelModalOpen(false);
            setOpenMenuId(null);

            pushToast({
              variant: "success",
              title: "Drive Cancelled",
              message: `${selectedDrive.title} has been cancelled.`,
            });
          } catch (error) {
            console.error("Failed to cancel drive:", error);
          }
        }}
      />

      {/* --- CREATE DONATION DRIVE MODAL --- */}
      <CreateDonationDriveModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={async (newDrive) => {
          try {
            const { bannerFile, bannerUrl, bannerTemplate, ...createData } = newDrive;

            const bannerImage =
              bannerTemplate?.image
                ? optimizeImage(bannerTemplate.image)
                : "";

            const response = await api.post(
              "/donation-drives",
              {
                title: createData.title,
                bannerImage,
                description: createData.description,
                municipality: createData.municipality,
                venue: createData.venue,
                driveDate: createData.date,
                startTime: createData.startTime,
                endTime: createData.endTime,
                targetDonors: createData.maxParticipants,
              }
            );

            const createdDrive = response.data?.data || response.data;

            let finalDrive = createdDrive;
            if (bannerFile) {
              const bannerImage = await uploadDriveBanner(createdDrive.driveId, bannerFile);
              finalDrive = { ...createdDrive, bannerImage };
            }

            setDrives((prev) => [...prev, finalDrive]);

            setIsCreateModalOpen(false);

            pushToast({
              variant: "success",
              title: "Drive Created",
              message: `${createdDrive.title} has been successfully created.`,
            });
          } catch (error) {
              console.error(
                "Failed to create donation drive:",
                error.response?.data || error
              );

              pushToast({
                variant: "error",
                title: "Creation Failed",
                message: "Unable to create the donation drive.",
              });
            }
        }}
      />

      {/* --- EDIT DONATION DRIVE MODAL --- */}
      <EditDonationDriveModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        driveData={selectedDrive}
        onSave={async (updatedData) => {
          try {
            const { bannerFile, bannerUrl, bannerTemplate, ...cleanData } = updatedData;

            // When a banner template is chosen (no file upload), persist its
            // optimized Cloudinary URL as the drive banner.
            if (bannerTemplate?.image && !bannerFile) {
              cleanData.bannerImage = optimizeImage(bannerTemplate.image);
            }

            const response = await api.put(
              `/donation-drives/${selectedDrive.driveId}`,
              cleanData
            );

            const updatedDrive = response.data?.data || response.data;

            let finalDrive = updatedDrive;
            if (bannerFile) {
              const bannerImage = await uploadDriveBanner(selectedDrive.driveId, bannerFile);
              finalDrive = { ...updatedDrive, bannerImage };
            }

            setDrives((prev) =>
              prev.map((d) =>
                d.driveId === selectedDrive.driveId
                  ? finalDrive
                  : d
              )
            );

            setIsEditModalOpen(false);

            pushToast({
              variant: "edit",
              title: "Drive Updated",
              message: `${selectedDrive.title} has been updated.`,
            });
          } catch (error) {
            console.error(
              "Failed to update drive:",
              error.response?.data || error
            );

            pushToast({
              variant: "error",
              title: "Update Failed",
              message: "Unable to update the donation drive.",
            });
          }
        }}
      />

      {/* --- EXPORT DRIVE RECORDS MODAL --- */}
      <ExportDriveRecordsModal
        isOpen={isExportRecordsModalOpen}
        onClose={() => setIsExportRecordsModalOpen(false)}
        onExport={(payload) => {
          setIsExportRecordsModalOpen(false);
          const periodLabel = buildPeriodLabel(payload);

          const headers = [
            "Drive ID", "Title", "Date", "Start Time", "End Time",
            "Municipality", "Venue", "Status", "Registered", "Attended",
            "Units Collected", "Deferred",
          ];

          const rows = drives
            .filter((d) => d.status === "completed" && driveMatchesPeriod(d, payload))
            .map((d) => [
              d.driveId || "—",
              d.title || "—",
              d.driveDate || "—",
              d.startTime || "—",
              d.endTime || "—",
              d.municipality || "—",
              d.venue || "—",
              d.status ? titleCase(d.status) : "—",
              d.registeredCount ?? 0,
              d.attendanceCount ?? 0,
              d.successfulDonationCount ?? 0,
              d.deferred ?? 0,
            ]);

          const ext = payload.format === "pdf" ? "pdf" : "xlsx";
          downloadExport({
            format: payload.format,
            fileName: `Drive Records Report${periodLabel ? ` (${periodLabel})` : ""}.${ext}`,
            sheetName: "Drive Records",
            title: "Donation Drive Records Report",
            subtitle: `${periodLabel || "All completed drives"} · ${rows.length} record${
              rows.length === 1 ? "" : "s"
            }`,
            orientation: "landscape",
            headers,
            rows,
          });

          pushToast({
            type: "success",
            title: "Export Complete",
            message: "Drive records have been downloaded.",
          });
        }}
      />

      {/* --- EXPORT DRIVE REPORT MODAL (single record) --- */}
      <ExportDriveReportModal
        isOpen={!!exportReportTarget}
        driveTitle={exportReportTarget?.title}
        onClose={() => setExportReportTarget(null)}
        onExport={(payload) => {
          const drive = exportReportTarget;
          const driveTitle = drive?.title || "Drive";
          setExportReportTarget(null);

          const headers = [
            "Drive ID", "Title", "Date", "Start Time", "End Time",
            "Municipality", "Venue", "Description", "Status", "Target Donors",
            "Registered", "Attended", "Units Collected", "Deferred",
          ];

          const rows = [
            [
              drive?.driveId || "—",
              drive?.title || "—",
              drive?.driveDate || "—",
              drive?.startTime || "—",
              drive?.endTime || "—",
              drive?.municipality || "—",
              drive?.venue || "—",
              drive?.description || "—",
              drive?.status ? titleCase(drive.status) : "—",
              drive?.targetDonors ?? 0,
              drive?.registeredCount ?? 0,
              drive?.attendanceCount ?? 0,
              drive?.successfulDonationCount ?? 0,
              drive?.deferred ?? 0,
            ],
          ];

          const ext = payload.format === "pdf" ? "pdf" : "xlsx";
          downloadExport({
            format: payload.format,
            fileName: `${driveTitle} Report.${ext}`,
            sheetName: "Drive Report",
            title: `${driveTitle} — Drive Report`,
            subtitle: `Drive outcome report · generated from the current drive data`,
            orientation: "landscape",
            headers,
            rows,
          });

          pushToast({
            type: "success",
            title: "Export Complete",
            message: `${driveTitle} report has been downloaded.`,
          });
        }}
      />

      {/* --- SHARED TOAST SYSTEM — export progress card + "Export Complete" confirmations, one shared stack --- */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast}>
        {exportToast && (
          <div className="pointer-events-auto w-full sm:w-[380px] bg-red-50/90 backdrop-blur-sm border border-red-100 rounded-2xl shadow-xl p-4 flex flex-col gap-2.5">
            <div className="flex items-start gap-3">
              <img
                src={exportToast.format === "pdf" ? PdfIconImg : ExcelIconImg}
                alt=""
                className="w-9 h-9 object-contain shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-800 truncate">{exportToast.fileName}</p>
                <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5 mt-0.5">
                  <svg className="w-3 h-3 animate-spin text-[#CB001D]" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Exporting...
                </p>
              </div>
              <button
                onClick={() => setExportToast(null)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer shrink-0"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
            <div className="w-full h-1.5 rounded-full bg-red-100/70 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{ width: `${exportToast.progress}%`, background: RED_GRADIENT }}
              />
            </div>
          </div>
        )}
      </ToastContainer>
    </motion.div>
  );
}