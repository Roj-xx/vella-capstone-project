import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiPlus,
  FiSearch,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiMapPin,
  FiCalendar,
  FiClock,
  FiUsers,
  FiCheckCircle,
  FiXCircle,
  FiCheck,
  FiX,
  FiDroplet,
  FiZap,
  FiActivity,
  FiAlertTriangle,
  FiAlertCircle,
  FiEye,
  FiDownload,
} from "react-icons/fi";
import { HiAdjustmentsHorizontal as HiAdjustments } from "react-icons/hi2";
import { BiSortAlt2 } from "react-icons/bi";
import api from "../services/api";
import { downloadExport, titleCase, dateMatchesPeriod, buildPeriodLabel } from "../lib/exportUtils";

// --- REUSED KPI ICONS (same assets already used on the Donation Drives page) ---
import ActiveDrivesIcon from "../assets/images/Icons/ActiveDrives-Icon.png";
import AvailableSlotsIcon from "../assets/images/Icons/AvailableSlots-Icon.png";
import RegisteredDonorsIcon from "../assets/images/Icons/RegisteredDonors-Icon.png";
import BloodUnitsIcon from "../assets/images/Icons/BloodUnits-Icon.png";
import RegisteredIcon from "../assets/images/Icons/RegisteredBlue-Icon.png";
import AttendedBlueIcon from "../assets/images/Icons/AttendedBlue-Icon.png";
import UnitsCollectedIcon from "../assets/images/Icons/UnitsCollected-Icon.png";
import EditIcon from "../assets/images/Icons/EditBlack-Icon.png";
import PdfIconImg from "../assets/images/Icons/PDF-Icon.png";
import ExcelIconImg from "../assets/images/Icons/Excel-Icon.png";

// --- CREATE / EDIT BLOOD REQUEST MODALS ---
import CreateBloodRequestModal from "../components/modals/RequestBlood/CreateBloodRequest";
import EditBloodRequestModal from "../components/modals/RequestBlood/EditBloodRequest";
import MarkAsFulfilledModal from "../components/modals/RequestBlood/MarkAsFulfilled";
import RescheduleRequestModal from "../components/modals/RequestBlood/RescheduleRequest";
import CancelRequestModal from "../components/modals/RequestBlood/CancelRequest";
import ExportRequestReportModal from "../components/modals/RequestBlood/ExportRequestReport";
import ExportRequestRecordsModal from "../components/modals/RequestBlood/ExportRequestRecords";
import ToastContainer from "../components/toast/ToastContainer";

// --- BRAND GRADIENTS (same stops used across Donation Drives / Manage Drives) ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";
const KPI_V2_GRADIENT = "linear-gradient(135deg, #700000 0%, #CD0022 45%, #FF456D 100%)";
const KPI_V3_GRADIENT = "linear-gradient(135deg, #CE1520 0%, #F53743 50%, #FF6D77 100%)";

// --- ACCENT GRADIENT (matches the Figma "accent color" style: #600000 -> #BD001B -> #C80017) ---
const ACCENT_GRADIENT = "linear-gradient(135deg, #600000 0%, #BD001B 51%, #C80017 100%)";

const REQUESTS_PER_PAGE = 3;

const BLOOD_TYPE_OPTIONS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const MUNICIPALITY_OPTIONS = ["Mogpog", "Sta. Cruz", "Boac", "Gasan", "Buenavista", "Torrijos"];
const STATUS_FILTER_OPTIONS = [
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "rescheduled", label: "Rescheduled" },
];

const ACTIVE_STATUSES = ["upcoming", "full", "ongoing", "rescheduled"];
const RECORD_STATUSES = ["completed", "cancelled"];

const PRIORITY_CONFIG = {
  high: { label: "High Priority", classes: "border-rose-200 text-rose-600 bg-white", icon: FiAlertCircle },
  normal: { label: "Normal", classes: "border-emerald-200 text-emerald-600 bg-white", icon: FiAlertCircle },
};

const STATUS_CONFIG = {
  ongoing: { label: "On-Going", classes: "border-emerald-200 text-emerald-600 bg-white", dot: "bg-emerald-400" },
  upcoming: { label: "Upcoming", classes: "border-sky-200 text-sky-600 bg-white", dot: "bg-sky-400" },
  rescheduled: { label: "Rescheduled", classes: "border-amber-200 text-amber-600 bg-white", dot: "bg-amber-400" },
  completed: { label: "Fulfilled", classes: "border-violet-200 text-violet-600 bg-white", dot: "bg-violet-400" },
  fulfilled: { label: "Fulfilled", classes: "border-violet-200 text-violet-600 bg-white", dot: "bg-violet-400" },
  cancelled: { label: "Cancelled", classes: "border-slate-200 text-slate-500 bg-white", dot: "bg-slate-400" },
};

// --- KPI CARD (same visual language as the Donation Drives StatCard) ---
const StatCard = ({ iconSrc, label, tag, value, description, gradient = RED_GRADIENT }) => (
  <div
    className="relative rounded-2xl overflow-hidden bg-center p-5 flex flex-col justify-between text-white min-h-[168px] box-border shadow-sm transition-all duration-300 ease-out will-change-transform hover:scale-[1.03] hover:shadow-[0_0_35px_-5px_rgba(203,0,29,0.55)]"
    style={{ background: gradient }}
  >
    <div className="absolute -right-14 -top-14 w-56 h-56 pointer-events-none">
      <span className="absolute inset-0 m-auto w-16 h-16 rounded-full border-2 border-white/45 animate-ping" style={{ animationDuration: "5s" }} />
      <span className="absolute inset-0 m-auto w-28 h-28 rounded-full border-2 border-white/32 animate-ping" style={{ animationDuration: "5s", animationDelay: "1.6s" }} />
      <span className="absolute inset-0 m-auto w-44 h-44 rounded-full border-2 border-white/22 animate-ping" style={{ animationDuration: "5s", animationDelay: "3.2s" }} />
    </div>
    <div className="absolute -left-14 -bottom-14 w-56 h-56 pointer-events-none">
      <span className="absolute inset-0 m-auto w-16 h-16 rounded-full border-2 border-white/45 animate-ping" style={{ animationDuration: "5s", animationDelay: "0.8s" }} />
      <span className="absolute inset-0 m-auto w-28 h-28 rounded-full border-2 border-white/32 animate-ping" style={{ animationDuration: "5s", animationDelay: "2.4s" }} />
      <span className="absolute inset-0 m-auto w-44 h-44 rounded-full border-2 border-white/22 animate-ping" style={{ animationDuration: "5s", animationDelay: "4s" }} />
    </div>

    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-2 h-2 rounded-full bg-white shrink-0" />
        <span className="text-[11px] font-black uppercase tracking-widest text-white/90 truncate">{label}</span>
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

// --- MANAGE STATUS DROPDOWN MENU (mirrors ManageStatusMenu from Donation Drives) ---
const ManageRequestStatusMenu = ({ onMarkFulfilled, onPostpone, onCancel }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 8 }}
    className="absolute bottom-full right-0 mb-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 p-1.5"
  >
    <div className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
      Manage Request Status
    </div>
    <button
      onClick={onMarkFulfilled}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
    >
      <FiCheckCircle className="w-4 h-4 text-emerald-500" />
      Mark as Fulfilled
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
      Cancel Blood Request
    </button>
  </motion.div>
);

// --- SINGLE BLOOD REQUEST CARD ---
const RequestCard = ({ request, isMenuOpen, onToggleMenu, onManageRequest, onEdit, onMarkFulfilled, onPostpone, onCancel }) => {
  const percent = Math.min(100, Math.round((request.registered / request.capacity) * 100));
  const priority = PRIORITY_CONFIG[request.priority] || PRIORITY_CONFIG.normal;
  const status = STATUS_CONFIG[request.status] || STATUS_CONFIG.upcoming;

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col transition-all duration-300 ease-out will-change-transform hover:scale-[1.02] hover:shadow-[0_0_28px_-6px_rgba(203,0,29,0.4)]">

      {/* Blood type banner */}
      <div
        className="relative px-5 pt-5 pb-1 flex flex-col items-center text-center"
        style={{ background: "linear-gradient(180deg, #FFFFFF 0%, #FFEBEB 100%)" }}
      >
        <span
          className="text-6xl font-black tracking-tight"
          style={{
            backgroundImage: ACCENT_GRADIENT,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: "transparent",
          }}
        >
          {request.bloodType}
        </span>
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#C8102E]/80 mt-1">
          Blood Type Needed
        </p>

        <div className="w-full flex items-center justify-between mt-4">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${priority.classes}`}>
            <priority.icon className="w-3 h-3 shrink-0" />
            {priority.label}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${status.classes}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-base font-black text-slate-800 tracking-tight">{request.title}</h3>

        <div className="mt-2 space-y-1">
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <FiMapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-bold text-slate-700">{request.location.split(" - ")[0]}</span>
            <span className="text-slate-400">- {request.location.split(" - ")[1]}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <FiCalendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {request.date} • {request.time}
          </div>
        </div>

        <div className="border-t border-slate-100 mt-2 pt-1.5">
          <div className="flex items-center justify-between text-sm font-bold text-slate-700 mb-2">
            <span className="flex items-center gap-1.5">
              <FiUsers className="w-3.5 h-3.5 text-slate-400" />
              {request.registered} / {request.capacity}
            </span>
            <span>{percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${percent}%`, background: RED_GRADIENT }} />
          </div>
        </div>

        {onManageRequest && (
          <div className="flex items-center gap-1.5 mt-3 relative">
            <button
              onClick={onManageRequest}
              style={{ background: RED_GRADIENT, borderRadius: "100px" }}
              className="flex-1 min-w-0 px-3.5 py-2 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
            >
              Manage Request <FiChevronRight className="w-3.5 h-3.5 shrink-0" />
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
                  <ManageRequestStatusMenu onMarkFulfilled={onMarkFulfilled} onPostpone={onPostpone} onCancel={onCancel} />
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
        )}
      </div>
    </div>
  );
};

// --- SMALL LABELED STAT USED INSIDE A RECORD CARD (Registered / Attended / Units Collected / Deferred) ---
const RequestRecordMiniStat = ({ icon: Icon, iconSrc, value, label, tone }) => {
  const TONES = {
    blue: "bg-blue-50 text-blue-600",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TONES[tone]}`}>
        {iconSrc ? <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain" /> : <Icon className="w-3.5 h-3.5" />}
      </div>
      <span className="text-lg font-black text-slate-800 leading-none">{value ?? "—"}</span>
      <span className="text-[11px] font-semibold text-slate-400">{label}</span>
    </div>
  );
};

// --- SINGLE REQUEST RECORD CARD (fulfilled requests show outcome stats + actions; cancelled ones show neither) ---
const RequestRecordCard = ({ record, onViewDetails, onExportReport }) => {
  const isCancelled = record.status === "cancelled";
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col sm:flex-row min-h-[220px]">
      {/* Blood type banner */}
      <div
        className="relative w-full sm:w-56 shrink-0 flex flex-col items-center justify-center py-6"
        style={{ background: "linear-gradient(180deg, #FFFFFF 0%, #FFEBEB 100%)" }}
      >
        <span
          className="text-5xl font-black tracking-tight"
          style={{
            backgroundImage: ACCENT_GRADIENT,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: "transparent",
          }}
        >
          {record.bloodType}
        </span>
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#C8102E]/80 mt-1">Blood Type</p>
        <span
          className={`absolute bottom-4 right-4 inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold border bg-white ${
            isCancelled ? "border-rose-200 text-rose-600" : "border-emerald-200 text-emerald-600"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isCancelled ? "bg-rose-400" : "bg-emerald-400"}`} />
          {isCancelled ? "Cancelled" : "Fulfilled"}
        </span>
      </div>

      {/* Content + actions merged into one column */}
      <div className="flex-1 min-w-0 p-4 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-black text-slate-800 tracking-tight">{record.title || `${record.bloodType} Blood Type Needed`}</h3>
            <div className="mt-2 space-y-1">
              <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
                <FiMapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-bold text-slate-700">{record.location.split(" - ")[0]}</span>
                <span className="text-slate-400">· {record.location.split(" - ")[1]}</span>
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <FiCalendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {record.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <FiClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {record.time}
                </span>
              </div>
            </div>
          </div>
          <span className="shrink-0 text-[11px] font-bold px-3 py-1 rounded-full border border-slate-200 text-slate-400 bg-slate-50/60 whitespace-nowrap">
            {isCancelled ? "Cancelled" : "Archived Record"}
          </span>
        </div>
          
        <div className="border-t border-slate-100 mt-3 pt-3 flex items-center justify-between gap-4">
          {isCancelled ? (
  <p className="text-sm italic text-slate-400 font-medium">
    No outcome data available for cancelled requests.
  </p>
) : (
  <>
    <div className="grid grid-cols-4 gap-4">
      <RequestRecordMiniStat
        iconSrc={RegisteredIcon}
        value={record.registered}
        label="Registered"
        tone="blue"
      />
      <RequestRecordMiniStat
        iconSrc={AttendedBlueIcon}
        value={record.attended}
        label="Attended"
        tone="sky"
      />
      <RequestRecordMiniStat
        iconSrc={UnitsCollectedIcon}
        value={record.unitsCollected}
        label="Units Collected"
        tone="emerald"
      />
      <RequestRecordMiniStat
        icon={FiAlertTriangle}
        value={record.deferred}
        label="Deferred"
        tone="amber"
      />
    </div>
  </>
)}

          {isCancelled ? (
            <span className="shrink-0 text-sm text-slate-400 font-medium">No report available.</span>
          ) : (
            <div className="shrink-0 flex flex-col gap-2">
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
    </div>
  );
};

// --- MONTH/DAY GROUP LABEL WITHIN AN EXPANDED YEAR ---
const RequestRecordMonthLabel = ({ date }) => {
  if (!date) return null;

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

// --- YEAR-GROUPED ACCORDION TIMELINE FOR THE "REQUEST RECORDS" TAB ---
const RequestRecordsTimeline = ({ records, onViewDetails, onExportReport }) => {
  const grouped = records.reduce((acc, r) => {
    const year = r.date.split(", ")[1];
    (acc[year] = acc[year] || []).push(r);
    return acc;
  }, {});
  const years = Object.keys(grouped).sort((a, b) => b - a);
  const [expandedYear, setExpandedYear] = useState(years[0] || null);

  if (years.length === 0) {
    return <div className="py-16 text-center text-sm text-slate-400 font-medium">No blood request records match your search.</div>;
  }

  return (
    <div className="space-y-2">
      {years.map((year, idx) => {
        const yearRecords = grouped[year];
        const isExpanded = expandedYear === year;
        const isMostRecentYear = idx === 0;
        const fulfilledCount = yearRecords.filter((r) => r.status === "completed" || r.status === "fulfilled").length;
        const totalAttended = yearRecords.reduce((sum, r) => sum + (r.attended || 0), 0);
        const totalUnits = yearRecords.reduce((sum, r) => sum + (r.unitsCollected || 0), 0);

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
                {isMostRecentYear ? `${fulfilledCount} Completed Requests` : `${yearRecords.length} records`}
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

            {/* Expanded request list, grouped by month/day marker */}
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
                      <div key={record.id} className="space-y-2.5 relative">
                        <RequestRecordMonthLabel date={record.date} />
                        <RequestRecordCard record={record} onViewDetails={onViewDetails} onExportReport={onExportReport} />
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

// --- EXPORT PROGRESS TOAST — file-download-style card shown while a report is being generated ---
const ExportProgressToast = ({ format, fileName, progress, onDismiss }) => {
  const isDone = progress >= 100;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.95, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className="pointer-events-auto relative w-full sm:w-[380px] bg-white rounded-2xl shadow-xl pl-3.5 pr-3 py-3.5 overflow-hidden"
    >
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 flex items-center justify-center shrink-0">
          <img src={format === "pdf" ? PdfIconImg : ExcelIconImg} alt={format} className="w-8 h-8 object-contain" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold text-slate-800 truncate">{fileName}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            {isDone ? (
              <FiCheckCircle className="text-emerald-500 text-xs shrink-0" />
            ) : (
              <span className="w-3 h-3 rounded-full border-2 border-red-200 border-t-[#C8102E] animate-spin shrink-0" />
            )}
            <span className="text-[11px] font-semibold text-slate-400">{isDone ? "Exported" : "Exporting..."}</span>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer shrink-0"
        >
          <FiX className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-2.5 h-1 w-full rounded-full bg-red-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%`, background: RED_GRADIENT }}
        />
      </div>
    </motion.div>
  );
};

export default function RequestBlood() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("active");
  const [requests, setRequests] = useState([]);
  const [deferredCounts, setDeferredCounts] = useState({});
  useEffect(() => {
    if (!Object.keys(deferredCounts).length) return;

    setRequests((prevRequests) =>
      prevRequests.map((request) => ({
        ...request,
        deferred: deferredCounts[request.id]?.deferred || 0,
        unitsCollected: deferredCounts[request.id]?.unitsCollected || 0,
      }))
    );
  }, [deferredCounts]);
  const records = requests.filter((r) =>
    RECORD_STATUSES.includes(r.status)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterView, setFilterView] = useState("menu"); // "menu" | "bloodType" | "priority" | "status" | "municipality"
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [activeSort, setActiveSort] = useState("newest");
  const [selectedPriority, setSelectedPriority] = useState(null);
  const [selectedBloodType, setSelectedBloodType] = useState(null);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState(null);
  const [selectedMunicipality, setSelectedMunicipality] = useState(null);

  const [page, setPage] = useState(0);
  const [showAllActive, setShowAllActive] = useState(false); // toggled by "View All Active Requests"
  const [openMenuId, setOpenMenuId] = useState(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [requestBeingEdited, setRequestBeingEdited] = useState(null);
  const [isMarkFulfilledModalOpen, setIsMarkFulfilledModalOpen] = useState(false);
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [requestBeingActioned, setRequestBeingActioned] = useState(null);
  const [isExportReportModalOpen, setIsExportReportModalOpen] = useState(false);
  const [requestBeingExported, setRequestBeingExported] = useState(null);
  const [isExportRecordsModalOpen, setIsExportRecordsModalOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState(null); // { format, fileName, progress } | null
  const [toasts, setToasts] = useState([]);

  const filterRef = useRef(null);
  const sortRef = useRef(null);

  const fetchBloodRequests = async () => {
    try {
      const response = await api.get("/blood-requests");
      const requestsData = response.data.data || [];

      const deferredEntries = await Promise.all(
        requestsData.map(async (request) => {
          try {
            const donationRes = await api.get(
              `/blood-requests/${request.requestId}/donation-records`
            );

            const records = donationRes.data?.data || [];
            const deferredCount = records.filter(
              (record) => record.bloodStatus === "deferred"
            ).length;

            const unitsCollectedCount = records.filter(
              (record) => record.bloodStatus === "verified"
            ).length;

            return [
              request.requestId,
              {
                deferred: deferredCount,
                unitsCollected: unitsCollectedCount,
              },
            ];
          } catch (error) {
            console.error(
              `Failed to fetch donation records for ${request.requestId}:`,
              error
            );

            return [request.requestId, 0];
          }
        })
      );

      setDeferredCounts(Object.fromEntries(deferredEntries));
      setRequests(
        (response.data.data || []).map((request) => ({
          ...request,
          id: request.requestId,
          bloodType: request.bloodTypeNeeded,
          urgency: request.urgencyLevel,
          priority: request.urgencyLevel,
          date: formatDisplayDate(request.requestDate),
          time: `${request.startTime} - ${request.endTime}`,
          location: `${request.municipality} - ${request.venue}`,
          registered: request.registeredCount,
          attended: request.attendanceCount,
          unitsCollected: request.successfulDonationCount,
          capacity: request.targetDonors,
        }))
      );
    } catch (error) {
      console.error("Failed to fetch blood requests:", error);
    }
  };

  useEffect(() => {
    fetchBloodRequests();
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (filterRef.current && !filterRef.current.contains(e.target)) setIsFilterOpen(false);
      if (sortRef.current && !sortRef.current.contains(e.target)) setIsSortOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeRequests = requests.filter((r) =>
    ACTIVE_STATUSES.includes(r.status)
  );

  const activeList =
    activeTab === "records" ? records : activeRequests;
    const filteredRequests = useMemo(() => {
      let list = [...activeList];

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (r) => r.bloodType.toLowerCase().includes(q) || r.location.toLowerCase().includes(q)
      );
    }

    if (selectedPriority) {
      list = list.filter((r) => r.urgency === selectedPriority);
    }

    if (selectedBloodType) {
      list = list.filter((r) => r.bloodType === selectedBloodType);
    }

    if (selectedStatusFilter) {
      list = list.filter((r) => r.status === selectedStatusFilter);
    }

    if (selectedMunicipality) {
      list = list.filter((r) => r.location.split(" - ")[0] === selectedMunicipality);
    }

    if (activeSort === "oldest") {
      list = [...list].reverse();
    }

    return list;
  }, [activeList, searchQuery, selectedPriority, selectedBloodType, selectedStatusFilter, selectedMunicipality, activeSort]);

  useEffect(() => {
    setPage(0);
    setShowAllActive(false);
  }, [activeTab, searchQuery, selectedPriority, selectedBloodType, selectedStatusFilter, selectedMunicipality, activeSort]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / REQUESTS_PER_PAGE));
  const visibleRequests = showAllActive
    ? filteredRequests
    : filteredRequests.slice(page * REQUESTS_PER_PAGE, page * REQUESTS_PER_PAGE + REQUESTS_PER_PAGE);
  const goToPage = (next) => setPage((prev) => Math.max(0, Math.min(totalPages - 1, prev + next)));

  const isFilterActive = !!(selectedPriority || selectedBloodType || selectedStatusFilter || selectedMunicipality);
  const isSortActive = activeSort !== "newest";

  const totalActiveRequests = activeList.length;

  const totalAvailableSlots = activeList.reduce(
    (sum, r) => sum + Math.max(0, r.capacity - r.registered),
    0
  );

  const totalRegisteredDonors = activeList.reduce(
    (sum, r) => sum + r.registered,
    0
  );

  const completedRequests = records.filter(
  (r) => r.status === "completed"
);

  const completedRequestCount = completedRequests.length;

  const attendedParticipants = completedRequests.reduce(
    (sum, r) => sum + (r.attendanceCount || 0),
    0
  );

  const bloodUnitsCollected = completedRequests.reduce(
    (sum, r) => sum + (r.successfulDonationCount || 0),
    0
  );

  const handleConfirmMarkFulfilled = async () => {
    if (!requestBeingActioned) return;

    try {
      await api.patch(
        `/blood-requests/${requestBeingActioned.id}/complete`,
        {}
      );

      await fetchBloodRequests();

      setIsMarkFulfilledModalOpen(false);

      pushToast(
        "success",
        "Marked as Fulfilled",
        `${requestBeingActioned.bloodType} blood request has been closed and recorded as fulfilled.`,
        "check"
      );

      setRequestBeingActioned(null);
    } catch (error) {
      console.error("Failed to mark request as fulfilled:", error);
    }
  };

  const handleSaveReschedule = async ({ newDate, startTime, endTime, reason }) => {
    if (!requestBeingActioned) return;
    try {
      await api.patch(
        `/blood-requests/${requestBeingActioned.id}/postpone`,
        {
          requestDate: newDate,
          startTime,
          endTime,
          reason,
        }
      );

      await fetchBloodRequests();
    } catch (error) {
      console.error("Failed to postpone blood request:", error);
      return;
    }
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestBeingActioned.id
          ? {
              ...r,
              status: "rescheduled",
              date: formatDisplayDate(newDate) || r.date,
              time: startTime && endTime ? `${startTime} - ${endTime}` : r.time,
              rescheduleReason: reason,
            }
          : r
      )
    );

    setIsRescheduleModalOpen(false);
    pushToast("warning", "Blood Request Rescheduled", `${requestBeingActioned.bloodType} blood request has been rescheduled to a new schedule.`, "calendar");
    setRequestBeingActioned(null);
  };

  const handleConfirmCancel = async ({ reason }) => {
    if (!requestBeingActioned) return;
    try {
      await api.patch(
        `/blood-requests/${requestBeingActioned.id}/cancel`,
        { reason }
      );

      await fetchBloodRequests();
    } catch (error) {
      console.error("Failed to cancel blood request:", error);
      return;
    }
    setRequests((prev) =>
      prev.map((r) => (r.id === requestBeingActioned.id ? { ...r, status: "cancelled", cancelReason: reason } : r))
    );
    setIsCancelModalOpen(false);
    pushToast("error", "Blood Request Cancelled", `${requestBeingActioned.bloodType} blood request has been cancelled.`, "x");
    setRequestBeingActioned(null);
  };

  const handleExportReport = ({ format, scope }) => {
    if (!requestBeingExported) return;
    setIsExportReportModalOpen(false);
    const req = requestBeingExported;
    const ext = format === "pdf" ? "pdf" : "xlsx";
    const scopeLabel = scope === "filtered" ? "Filtered" : "Full";

    const headers = [
      "Request ID", "Title", "Blood Type", "Urgency", "Date", "Time",
      "Location", "Status", "Registered", "Attended", "Units Collected",
      "Deferred",
    ];

    const rows = [
      [
        req.requestId || req.id || "—",
        req.title || `${req.bloodType} Blood Type Needed`,
        req.bloodType || "—",
        req.urgency ? titleCase(req.urgency) : "—",
        req.date || "—",
        req.time || "—",
        req.location || "—",
        req.status ? titleCase(req.status) : "—",
        req.registered ?? 0,
        req.attended ?? 0,
        req.unitsCollected ?? 0,
        (deferredCounts[req.requestId]?.deferred ?? 0),
      ],
    ];

    downloadExport({
      format,
      fileName: `${req.bloodType} Request Report (${scopeLabel}).${ext}`,
      sheetName: "Request Report",
      title: `${req.bloodType} Blood Request Report`,
      subtitle: "Individual blood request report",
      orientation: "landscape",
      headers,
      rows,
    });

    setRequestBeingExported(null);
    pushToast(
      "success",
      "Export Complete",
      `${req.bloodType} request report has been downloaded.`,
      "check"
    );
  };

  const handleExportRecords = (payload) => {
    setIsExportRecordsModalOpen(false);
    const periodLabel = buildPeriodLabel(payload);

    const headers = [
      "Request ID", "Title", "Blood Type", "Urgency", "Date", "Time",
      "Location", "Status", "Registered", "Attended", "Units Collected",
      "Deferred",
    ];

    const rows = records
      .filter((r) => dateMatchesPeriod(r.requestDate, payload))
      .map((r) => [
        r.requestId || r.id || "—",
        r.title || `${r.bloodType} Blood Type Needed`,
        r.bloodType || "—",
        r.urgency ? titleCase(r.urgency) : "—",
        r.date || "—",
        r.time || "—",
        r.location || "—",
        r.status ? titleCase(r.status) : "—",
        r.registered ?? 0,
        r.attended ?? 0,
        r.unitsCollected ?? 0,
        (deferredCounts[r.requestId]?.deferred ?? 0),
      ]);

    const ext = payload?.format === "pdf" ? "pdf" : "xlsx";
    downloadExport({
      format: payload?.format,
      fileName: `Blood Request Records${periodLabel ? ` (${periodLabel})` : ""}.${ext}`,
      sheetName: "Request Records",
      title: "Blood Request Records Report",
      subtitle: `${periodLabel || "All records"} · ${rows.length} record${
        rows.length === 1 ? "" : "s"
      }`,
      orientation: "landscape",
      headers,
      rows,
    });

    pushToast(
      "success",
      "Export Complete",
      "Blood request records have been downloaded.",
      "check"
    );
  };

  // --- EXPORT PROGRESS SIMULATION ---
  // Self-scheduling effect: each tick nudges progress forward and re-runs itself via the
  // `exportProgress` dependency, until it hits 100%, then fires the success toast and clears.
  useEffect(() => {
    if (!exportProgress) return;
    if (exportProgress.progress >= 100) {
      const doneTimer = setTimeout(() => {
        pushToast(
          "success",
          "Export Complete",
          `${exportProgress.fileName} has been exported as a ${exportProgress.format === "pdf" ? "PDF" : "Excel"} file.`,
          "check"
        );
        setExportProgress(null);
      }, 500);
      return () => clearTimeout(doneTimer);
    }
    const tick = setTimeout(() => {
      setExportProgress((prev) => (prev ? { ...prev, progress: Math.min(prev.progress + 12 + Math.random() * 10, 100) } : prev));
    }, 220);
    return () => clearTimeout(tick);
  }, [exportProgress]);

  // --- TOASTS ---
  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const pushToast = (variant, title, message, icon) => {
    const toastId = Date.now();
    setToasts((prev) => [...prev, { id: toastId, variant, title, message, icon }]);
    setTimeout(() => dismissToast(toastId), 4000);
  };

  // Both modals work with plain "YYYY-MM-DD" <input type="date"> values, but every request
  // record on this page displays dates as "Apr 15, 2026" — this bridges the two.
  const formatDisplayDate = (isoDate) => {
    if (!isoDate) return "";
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  // --- CREATE ---
  const handleCreateRequest = async (newRequest) => {
    try {
      const payload = {
        title: newRequest.title,
        bloodTypeNeeded: newRequest.bloodType,
        urgencyLevel: newRequest.priority,
        description: newRequest.description,
        venue: newRequest.venue,
        municipality: newRequest.municipality,
        requestDate: newRequest.date,
        startTime: newRequest.startTime,
        endTime: newRequest.endTime,
        targetDonors: newRequest.maxParticipants,
      };

      await api.post("/blood-requests", payload);
      await fetchBloodRequests();

      setIsCreateModalOpen(false);

      pushToast(
        "success",
        "Blood Request Created",
        `${newRequest.bloodType} blood request has been published.`,
        "check"
      );
    } catch (error) {
      console.error(
        "Failed to create blood request:",
        error.response?.data || error
      );
    }
  };

  // --- EDIT / SAVE ---
  const handleSaveRequest = async (updatedRequest) => {
    if (!requestBeingEdited) return;

    try {
      const payload = {
        title: updatedRequest.title,
        bloodTypeNeeded: updatedRequest.bloodType,
        description: updatedRequest.description,
        venue: updatedRequest.venue,
        municipality: updatedRequest.municipality,
        requestDate: updatedRequest.date,
        startTime: updatedRequest.startTime,
        endTime: updatedRequest.endTime,
        urgencyLevel: updatedRequest.priority,
        targetDonors: updatedRequest.capacity,
      };

      await api.put(
        `/blood-requests/${requestBeingEdited.id}`,
        payload
      );

      await fetchBloodRequests();

      setIsEditModalOpen(false);
      setRequestBeingEdited(null);

      pushToast(
        "success",
        "Blood Request Updated",
        `${updatedRequest.bloodType} blood request has been updated.`,
        "check"
      );
    } catch (error) {
      console.error(
        "Failed to update blood request:",
        error.response?.data || error
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800">
            {activeTab === "records" ? "Request Blood" : "Request Blood"}
          </h1>
          <p className="text-slate-400 text-sm mt-0.5 font-medium">
            {activeTab === "records"
              ? "View all completed blood requests and their outcomes."
              : "Create, organize, and monitor blood requests"}
          </p>
        </div>
        {activeTab === "records" ? (
          <button
            onClick={() => setIsExportRecordsModalOpen(true)}
            style={{ background: RED_GRADIENT, borderRadius: "100px" }}
            className="px-5 py-2.5 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <FiDownload className="text-base" /> Export Request Records
          </button>
        ) : (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            style={{ background: RED_GRADIENT, borderRadius: "100px" }}
            className="px-5 py-2.5 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <FiPlus className="text-base" /> Create Blood Requests
          </button>
        )}
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {activeTab === "records" ? (
          <>
            <StatCard
              gradient={KPI_V2_GRADIENT}
              iconSrc={ActiveDrivesIcon}
              label="Completed Blood Requests"
              tag="Completed"
              value={completedRequestCount}
              description="Total blood requests successfully completed during the selected year."
            />
            <StatCard
              gradient={KPI_V3_GRADIENT}
              iconSrc={AvailableSlotsIcon}
              label="Attended Participants"
              tag="Attended"
              value={attendedParticipants}
              description="Total participants who attended fulfilled blood requests during the selected year."
            />
            <StatCard
              gradient={KPI_V3_GRADIENT}
              iconSrc={BloodUnitsIcon}
              label="Blood Units Collected"
              tag="Collected"
              value={bloodUnitsCollected}
              description="Total blood units successfully collected during fulfilled blood requests for the selected year."
            />
          </>
        ) : (
          <>
        <StatCard
          gradient={KPI_V2_GRADIENT}
          iconSrc={ActiveDrivesIcon}
          label="Total Active Requests"
          tag="Active"
          value={totalActiveRequests}
          description="Blood requests that are currently active and accepting donor registrations across the system."
        />
        <StatCard
          gradient={KPI_V3_GRADIENT}
          iconSrc={AvailableSlotsIcon}
          label="Total Available Slots"
          tag="Available"
          value={totalAvailableSlots}
          description="Remaining participant slots available across all active blood requests for registration."
        />
        <StatCard
          gradient={KPI_V3_GRADIENT}
          iconSrc={RegisteredDonorsIcon}
          label="Registered Donors"
          tag="Registered"
          value={totalRegisteredDonors}
          description="Donors currently registered to participate in ongoing and upcoming blood requests."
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
                layoutId="requestTabPill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                style={{ background: RED_GRADIENT }}
                className="absolute inset-0 rounded-full z-0"
              />
            )}
            <span className="relative z-10">Active Requests ({activeRequests.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("records")}
            className={`relative px-4 py-1.5 rounded-full transition-colors duration-200 cursor-pointer select-none outline-none whitespace-nowrap text-xs ${
              activeTab === "records" ? "text-white font-bold" : "text-slate-500 hover:text-slate-900 font-semibold"
            }`}
          >
            {activeTab === "records" && (
              <motion.div
                layoutId="requestTabPill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                style={{ background: RED_GRADIENT }}
                className="absolute inset-0 rounded-full z-0"
              />
            )}
            <span className="relative z-10">Request Records</span>
          </button>
        </div>

        <div className="relative z-30 flex flex-col sm:flex-row gap-3 items-center w-full lg:w-auto">
          <div className="relative w-full sm:w-56">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Requests..."
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200/80 rounded-full text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium"
            />
          </div>

          {/* FILTERS TOOL */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setIsFilterOpen((o) => !o);
                setIsSortOpen(false);
                setFilterView("menu");
              }}
              style={{
                borderRadius: "100px",
                ...(isFilterActive && {
                  border: "1.5px solid transparent",
                  backgroundImage: `linear-gradient(white, white), ${RED_GRADIENT}`,
                  backgroundOrigin: "border-box",
                  backgroundClip: "padding-box, border-box",
                }),
              }}
              className={`h-11 px-4 text-sm font-semibold flex items-center gap-2 hover:bg-slate-50 transition-all cursor-pointer whitespace-nowrap ${
                isFilterActive ? "text-[#C8102E] bg-white" : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              <HiAdjustments className={`text-lg ${isFilterActive ? "text-[#C8102E]" : "text-slate-400"}`} />
              Filters
              <FiChevronDown className={`text-xs transition-transform duration-200 ${isFilterOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {isFilterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 top-full mt-2 w-[230px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 font-medium text-slate-700"
                >
                  {filterView === "menu" && (
                    <>
                      <div className="px-3 py-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-800">Filter by</span>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <FiX className="text-sm" />
                        </button>
                      </div>
                      <div className="h-px bg-slate-100 mx-1 mb-1" />
                      {isFilterActive && (
                        <button
                          onClick={() => {
                            setSelectedBloodType(null);
                            setSelectedPriority(null);
                            setSelectedStatusFilter(null);
                            setSelectedMunicipality(null);
                          }}
                          className="mx-3 mb-1.5 text-left text-xs font-bold text-[#C8102E] hover:underline cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                      <button
                        onClick={() => setFilterView("bloodType")}
                        className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center gap-2.5 cursor-pointer transition-colors
                          ${selectedBloodType ? "text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-700"}`}
                      >
                        <FiDroplet className="text-sm shrink-0" />
                        <span className="flex-1">Blood Type</span>
                        <FiChevronRight className="text-sm text-slate-400" />
                      </button>
                      <button
                        onClick={() => setFilterView("priority")}
                        className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center gap-2.5 cursor-pointer transition-colors
                          ${selectedPriority ? "text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-700"}`}
                      >
                        <FiZap className="text-sm shrink-0" />
                        <span className="flex-1">Priority Level</span>
                        <FiChevronRight className="text-sm text-slate-400" />
                      </button>
                      <button
                        onClick={() => setFilterView("status")}
                        className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center gap-2.5 cursor-pointer transition-colors
                          ${selectedStatusFilter ? "text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-700"}`}
                      >
                        <FiActivity className="text-sm shrink-0" />
                        <span className="flex-1">Request Status</span>
                        <FiChevronRight className="text-sm text-slate-400" />
                      </button>
                      <button
                        onClick={() => setFilterView("municipality")}
                        className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center gap-2.5 cursor-pointer transition-colors
                          ${selectedMunicipality ? "text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-700"}`}
                      >
                        <FiMapPin className="text-sm shrink-0" />
                        <span className="flex-1">Municipality</span>
                        <FiChevronRight className="text-sm text-slate-400" />
                      </button>
                    </>
                  )}

                  {filterView === "bloodType" && (
                    <>
                      <div className="px-1 py-2 flex items-center gap-2">
                        <button onClick={() => setFilterView("menu")} className="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
                          <FiChevronLeft className="text-sm" />
                        </button>
                        <span className="text-sm font-bold text-slate-800 flex-1">Blood Type</span>
                        <button onClick={() => setIsFilterOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                          <FiX className="text-sm" />
                        </button>
                      </div>
                      <div className="h-px bg-slate-100 mx-1 mb-1" />
                      {BLOOD_TYPE_OPTIONS.map((bt) => {
                        const isSelected = selectedBloodType === bt;
                        return (
                          <button
                            key={bt}
                            onClick={() => setSelectedBloodType(isSelected ? null : bt)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {bt}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </>
                  )}

                  {filterView === "priority" && (
                    <>
                      <div className="px-1 py-2 flex items-center gap-2">
                        <button onClick={() => setFilterView("menu")} className="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
                          <FiChevronLeft className="text-sm" />
                        </button>
                        <span className="text-sm font-bold text-slate-800 flex-1">Priority Level</span>
                        <button onClick={() => setIsFilterOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                          <FiX className="text-sm" />
                        </button>
                      </div>
                      <div className="h-px bg-slate-100 mx-1 mb-1" />
                      {["high", "normal"].map((p) => {
                        const isSelected = selectedPriority === p;
                        return (
                          <button
                            key={p}
                            onClick={() => setSelectedPriority(isSelected ? null : p)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {PRIORITY_CONFIG[p].label}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </>
                  )}

                  {filterView === "status" && (
                    <>
                      <div className="px-1 py-2 flex items-center gap-2">
                        <button onClick={() => setFilterView("menu")} className="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
                          <FiChevronLeft className="text-sm" />
                        </button>
                        <span className="text-sm font-bold text-slate-800 flex-1">Status</span>
                        <button onClick={() => setIsFilterOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                          <FiX className="text-sm" />
                        </button>
                      </div>
                      <div className="h-px bg-slate-100 mx-1 mb-1" />
                      {STATUS_FILTER_OPTIONS.map((opt) => {
                        const isSelected = selectedStatusFilter === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => setSelectedStatusFilter(isSelected ? null : opt.id)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {opt.label}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </>
                  )}

                  {filterView === "municipality" && (
                    <>
                      <div className="px-1 py-2 flex items-center gap-2">
                        <button onClick={() => setFilterView("menu")} className="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
                          <FiChevronLeft className="text-sm" />
                        </button>
                        <span className="text-sm font-bold text-slate-800 flex-1">Municipality</span>
                        <button onClick={() => setIsFilterOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                          <FiX className="text-sm" />
                        </button>
                      </div>
                      <div className="h-px bg-slate-100 mx-1 mb-1" />
                      {MUNICIPALITY_OPTIONS.map((m) => {
                        const isSelected = selectedMunicipality === m;
                        return (
                          <button
                            key={m}
                            onClick={() => setSelectedMunicipality(isSelected ? null : m)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {m}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* SORT TOOL */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setIsSortOpen((o) => !o);
                setIsFilterOpen(false);
              }}
              style={{
                borderRadius: "100px",
                ...(isSortActive && {
                  border: "1.5px solid transparent",
                  backgroundImage: `linear-gradient(white, white), ${RED_GRADIENT}`,
                  backgroundOrigin: "border-box",
                  backgroundClip: "padding-box, border-box",
                }),
              }}
              className={`h-11 px-4 text-sm font-semibold flex items-center gap-2 hover:bg-slate-50 transition-all cursor-pointer whitespace-nowrap ${
                isSortActive ? "text-[#C8102E] bg-white" : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              <BiSortAlt2 className={`text-lg ${isSortActive ? "text-[#C8102E]" : "text-slate-400"}`} />
              {activeSort === "oldest" ? "Oldest First" : "Newest First"}
              <FiChevronDown className={`text-xs transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence>
              {isSortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 top-full mt-2 w-[190px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 font-medium text-slate-700"
                >
                  <div className="px-3 py-2 text-sm font-bold text-slate-800">Sort by</div>
                  <div className="h-px bg-slate-100 mx-1 mb-1" />
                  {[{ id: "newest", label: "Newest First" }, { id: "oldest", label: "Oldest First" }].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setActiveSort(opt.id);
                        setIsSortOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors
                        ${activeSort === opt.id ? "bg-red-50/60 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                    >
                      {opt.label}
                      {activeSort === opt.id && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {activeTab === "active" && (
        <>
          {/* CAROUSEL CONTROLS */}
          <div className="flex items-center justify-between gap-3">
            {showAllActive ? (
              <p className="text-sm font-semibold text-slate-400">
                Showing all {filteredRequests.length} active request{filteredRequests.length === 1 ? "" : "s"}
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
              {showAllActive ? "Show Less" : "View All Active Requests"}
              <FiChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${showAllActive ? "rotate-90" : ""}`} />
            </button>
          </div>

          {/* REQUEST CARDS GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleRequests.length > 0 ? (
              visibleRequests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  isMenuOpen={openMenuId === request.id}
                  onToggleMenu={() => setOpenMenuId((prev) => (prev === request.id ? null : request.id))}
                  onManageRequest={() => navigate(`/system-user/requests/${request.id}/manage`)}
                  onEdit={() => {
                    setRequestBeingEdited(request);
                    setIsEditModalOpen(true);
                  }}
                  onMarkFulfilled={() => {
                    setRequestBeingActioned(request);
                    setIsMarkFulfilledModalOpen(true);
                    setOpenMenuId(null);
                  }}
                  onPostpone={() => {
                    setRequestBeingActioned(request);
                    setIsRescheduleModalOpen(true);
                    setOpenMenuId(null);
                  }}
                  onCancel={() => {
                    setRequestBeingActioned(request);
                    setIsCancelModalOpen(true);
                    setOpenMenuId(null);
                  }}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-16 text-slate-400 text-sm font-medium">
                No blood requests match the selected criteria.
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "records" && (
        <RequestRecordsTimeline
          records={filteredRequests}
          onViewDetails={(record) => navigate(`/system-user/requests/records/${record.id}`, { state: { record } })}
          onExportReport={(record) => {
            setRequestBeingExported(record);
            setIsExportReportModalOpen(true);
          }}
        />
      )}

      {/* --- CREATE BLOOD REQUEST MODAL --- */}
      <CreateBloodRequestModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateRequest}
      />

      {/* --- EDIT BLOOD REQUEST MODAL --- */}
      <EditBloodRequestModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setRequestBeingEdited(null);
        }}
        requestData={requestBeingEdited}
        onSave={handleSaveRequest}
      />

      {/* --- MARK AS FULFILLED MODAL --- */}
      <MarkAsFulfilledModal
        isOpen={isMarkFulfilledModalOpen}
        onClose={() => {
          setIsMarkFulfilledModalOpen(false);
          setRequestBeingActioned(null);
        }}
        onConfirm={handleConfirmMarkFulfilled}
      />

      {/* --- RESCHEDULE / POSTPONE MODAL --- */}
      <RescheduleRequestModal
        isOpen={isRescheduleModalOpen}
        onClose={() => {
          setIsRescheduleModalOpen(false);
          setRequestBeingActioned(null);
        }}
        onSave={handleSaveReschedule}
        requestLabel={requestBeingActioned ? `${requestBeingActioned.bloodType} Blood Request` : "Blood Request"}
      />

      {/* --- CANCEL REQUEST MODAL --- */}
      <CancelRequestModal
        isOpen={isCancelModalOpen}
        onClose={() => {
          setIsCancelModalOpen(false);
          setRequestBeingActioned(null);
        }}
        onConfirm={handleConfirmCancel}
      />

      {/* --- EXPORT REQUEST REPORT MODAL (per-record) --- */}
      <ExportRequestReportModal
        isOpen={isExportReportModalOpen}
        onClose={() => {
          setIsExportReportModalOpen(false);
          setRequestBeingExported(null);
        }}
        onExport={handleExportReport}
        requestTitle={requestBeingExported ? `${requestBeingExported.bloodType} Blood Type Needed` : ""}
      />

      {/* --- EXPORT REQUEST RECORDS MODAL (bulk, header button) --- */}
      <ExportRequestRecordsModal
        isOpen={isExportRecordsModalOpen}
        onClose={() => setIsExportRecordsModalOpen(false)}
        onExport={handleExportRecords}
      />

      {/* --- TOAST NOTIFICATIONS (bottom-right stack) --- */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast}>
        {exportProgress && (
          <ExportProgressToast
            key="export-progress-toast"
            format={exportProgress.format}
            fileName={exportProgress.fileName}
            progress={exportProgress.progress}
            onDismiss={() => setExportProgress(null)}
          />
        )}
      </ToastContainer>
    </div>
  );
}