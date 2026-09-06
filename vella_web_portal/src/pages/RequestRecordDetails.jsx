import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiDownload, FiSearch, FiMapPin, FiCalendar, FiClock, FiAlertTriangle, FiX, FiChevronDown, FiChevronLeft, FiChevronRight, FiCheck, FiDroplet, FiUser, FiCheckCircle } from "react-icons/fi";
import { HiAdjustments } from "react-icons/hi";
import { BiSortAlt2 } from "react-icons/bi";
import ToastContainer from "../components/toast/ToastContainer";
import ExportRequestReportModal from "../components/modals/RequestBlood/ExportRequestReport";
import api from "../services/api";
import { downloadExport, titleCase } from "../lib/exportUtils";

// --- ICONS SPECIFIED FOR THIS PAGE ---
// NOTE: RegisteredBlue-Icon.png, AttendedBlue-Icon.png, and UnitsCollected-Icon.png were not
// present in the last project zip I inspected — imported here exactly as named. If they're not
// in src/assets/images/Icons/ yet, this import will break the build until they're added.
import RegisteredBlueIcon from "../assets/images/Icons/RegisteredBlue-Icon.png";
import AttendedBlueIcon from "../assets/images/Icons/AttendedBlue-Icon.png";
import UnitsCollectedIcon from "../assets/images/Icons/UnitsCollected-Icon.png";
import CheckIconImg from "../assets/images/Icons/Check-Icon.png";
import CrossIconImg from "../assets/images/Icons/Cross-Icon.png";
import PdfIconImg from "../assets/images/Icons/PDF-Icon.png";
import ExcelIconImg from "../assets/images/Icons/Excel-Icon.png";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

const DONOR_TYPE_STYLES = {
  Regular: "bg-emerald-50 text-emerald-600 border border-emerald-100/70",
  Occasional: "bg-violet-50 text-violet-600 border border-violet-100/70",
  "First Time": "bg-blue-50 text-blue-600 border border-blue-100/70",
};

// --- SAMPLE DATA — this page will later receive the real record/participants via route state,
// the same way DriveRecordDetails.jsx receives its drive record (see `record` derivation below) ---
const SAMPLE_RECORD = {
  bloodType: "O+",
  location: "Mogpog - Mogpog Covered Court",
  date: "Apr 15, 2026",
  time: "8:00 AM - 4:00 PM",
  status: "fulfilled", // "fulfilled" | "cancelled"
  registered: 40,
  attended: 40,
  unitsCollected: 40,
  deferred: 0,
};

const SAMPLE_PARTICIPANTS = [
  { id: "p1", name: "Myren Joy N. Lawig", avatar: null, initial: "ML", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Regular", totalDonations: 4, donationOutcome: "collected", verificationOutcome: "verified", remark: null },
  { id: "p2", name: "Genroj Louise J. Laguna", avatar: null, initial: "GL", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "O+", donorType: "Occasional", totalDonations: 5, donationOutcome: "collected", verificationOutcome: "verified", remark: null },
  { id: "p3", name: "John Ryan P. Rodelas", avatar: null, initial: "JR", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "O+", donorType: "First Time", totalDonations: 7, donationOutcome: "collected", verificationOutcome: "deferred", remark: null },
  { id: "p4", name: "Jim Rodge M. Opis", avatar: null, initial: "JO", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Regular", totalDonations: 10, donationOutcome: "collected", verificationOutcome: "verified", remark: null },
  { id: "p5", name: "Ma. Josephine Morera", avatar: null, initial: "MJ", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "O+", donorType: "Regular", totalDonations: 12, donationOutcome: "not_collected", verificationOutcome: null, remark: "Low Hemoglobin" },
  { id: "p6", name: "Grace M. Monsanto", avatar: null, initial: "GM", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Occasional", totalDonations: 13, donationOutcome: "collected", verificationOutcome: "verified", remark: null },
  { id: "p7", name: "Ma. Erica Lawig", avatar: null, initial: "ME", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Occasional", totalDonations: 15, donationOutcome: "collected", verificationOutcome: "verified", remark: null },
  { id: "p8", name: "Grace M. Monsanto", avatar: null, initial: "GM", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Occasional", totalDonations: 13, donationOutcome: "not_collected", verificationOutcome: null, remark: "Low Hemoglobin" },
  { id: "p9", name: "Grace M. Monsanto", avatar: null, initial: "GM", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Occasional", totalDonations: 13, donationOutcome: "collected", verificationOutcome: "verified", remark: null },
  { id: "p10", name: "Grace M. Monsanto", avatar: null, initial: "GM", contact: "+63 970 478 7594", municipality: "Mogpog", barangay: "Laon", bloodType: "B+", donorType: "Occasional", totalDonations: 13, donationOutcome: "not_collected", verificationOutcome: null, remark: "Low Hemoglobin" },
];

// --- LARGE STAT BLOCK USED IN THE DRIVE INFO BANNER (Registered / Attended / Units Collected / Deferred) ---
const BannerStat = ({ icon: Icon, iconSrc, value, label, tone }) => {
  const TONES = {
    blue: "bg-blue-50 text-blue-600",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${TONES[tone]}`}>
        {iconSrc ? <img src={iconSrc} alt="" className="w-4 h-4 object-contain" /> : <Icon className="w-4 h-4" />}
      </div>
      <span className="text-2xl font-black text-slate-800 leading-none">{value ?? "—"}</span>
      <span className="text-xs font-semibold text-slate-400">{label}</span>
    </div>
  );
};

export default function RequestRecordDetails({record: recordProp, participants: participantsProp, onBack, onExportReport}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [participants, setParticipants] = useState([]);
  const [donationRecords, setDonationRecords] = useState([]);
  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        const requestId =
          location.state?.record?.requestId ||
          recordProp?.requestId;

        if (!requestId) {
          console.error("Request ID not found.");
          return;
        }

        const [participantsRes, donorsRes, donationRecordsRes] =
          await Promise.all([
            api.get(`/blood-requests/${requestId}/participants`),
            api.get(`/donor-applications?status=verified`),
            api.get(`/blood-requests/${requestId}/donation-records`),
          ]);
        console.log(
          "Request donation records:",
          donationRecordsRes.data
        );
        if (participantsRes.data?.success) {
          const donationList = donationRecordsRes.data?.data || [];
          const donationMap = {};

          donationList.forEach((record) => {
            donationMap[record.donorUid] = record;
          });

          const donorList = donorsRes.data?.data || [];
          const donorMap = {};

          donorList.forEach((application) => {
            donorMap[application.uid] = application;
          });

          const mappedParticipants = (
            participantsRes.data.data || []
          ).map((participant) => {
            const donorApp = donorMap[participant.donorUid] || {};
            const profile = donorApp.profile || {};
            const donorInfo = donorApp.donor || {};
            const donation = donationMap[participant.donorUid] || {};

            return {
              id: participant.participantId,
              participantId: participant.participantId,
              donorUid: participant.donorUid,
              donorId: participant.donorId,

              name:
                profile.fullName ||
                participant.donorId ||
                "Unknown Donor",

              bloodType: donorInfo.bloodType || "",
              donorType:
                donorInfo.donorType ||
                donorInfo.frequency ||
                "",
              contact: profile.mobileNumber || "",
              barangay: profile.barangay || "",
              municipality: profile.municipality || "",

              donationOutcome:
                participant.donationStatus === "donated"
                  ? "collected"
                  : participant.donationStatus === "not_donated"
                    ? "not_collected"
                    : "pending",

              totalDonations: donorApp.donationStats?.total || 0,

              verificationOutcome: donation.bloodStatus || null,

              attendanceStatus:
                participant.attendanceStatus || "joined",

              remarks: participant.remarks || "",
            };
          });

          setParticipants(mappedParticipants);
          if (donationRecordsRes.data?.success) {
            setDonationRecords(donationRecordsRes.data.data || []);
          }
        }
      } catch (error) {
        console.error(
          "Failed to fetch request participants:",
          error
        );
      }
    };

    fetchParticipants();
  }, [location.state, recordProp]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [filterStep, setFilterStep] = useState("menu"); // menu | donationStatus | verificationOutcome | bloodType | donorType
  const [selectedDonationStatus, setSelectedDonationStatus] = useState(null); // null | "collected" | "not_collected"
  const [selectedVerificationOutcome, setSelectedVerificationOutcome] = useState(null); // null | "verified" | "deferred"
  const [selectedBloodType, setSelectedBloodType] = useState(null);
  const [selectedDonorType, setSelectedDonorType] = useState(null);
  const [activeSort, setActiveSort] = useState("newest"); // newest | oldest | name-az | name-za
  const [currentPage, setCurrentPage] = useState(1);
  const ROWS_PER_PAGE = 8;
  const filterRef = useRef(null);
  const sortRef = useRef(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportToast, setExportToast] = useState(null); // { format, fileName, progress, runId } — local "Exporting..." progress card
  const [toasts, setToasts] = useState([]); // fed into the shared ToastContainer for the final success/error toast
  const exportRunIdRef = useRef(0);
  const exportIntervalRef = useRef(null); // holds the ONE active progress interval, if any

  // A record passed via navigate(path, { state: { record } }) — e.g. from the Request Records
  // tab's "View Details" button — takes priority over a prop or the built-in sample data.
  // NOTE: `participants` isn't passed through that navigation yet (INITIAL_RECORDS in
  // RequestBlood.jsx has no participant list per request), so it still falls back to
  // SAMPLE_PARTICIPANTS regardless of which record was clicked, until that's wired up too.
  const record = location.state?.record || recordProp;

  // Canonical display orders — options are still limited to what's actually present among
  // participants (see bloodTypeOptions/donorTypeOptions below), this just controls ordering.
  const BLOOD_TYPE_ORDER = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
  const DONOR_TYPE_ORDER = ["Regular", "Occasional", "First Time"];

  const bloodTypeOptions = BLOOD_TYPE_ORDER.filter((bt) => participants.some((p) => p.bloodType === bt));
  const donorTypeOptions = DONOR_TYPE_ORDER.filter((dt) => participants.some((p) => p.donorType === dt));

  const hasActiveFilters = Boolean(
    selectedDonationStatus || selectedVerificationOutcome || selectedBloodType || selectedDonorType
  );
  const clearAllFilters = () => {
    setSelectedDonationStatus(null);
    setSelectedVerificationOutcome(null);
    setSelectedBloodType(null);
    setSelectedDonorType(null);
    setFilterStep("menu");
    setCurrentPage(1);
  };

  const registeredCount = participants.length;

  const attendedCount = participants.filter(
    (p) => p.attendanceStatus === "present"
  ).length;

  const unitsCollectedCount = donationRecords.filter(
    (record) => record.bloodStatus === "verified"
  ).length;

  const deferredCount = donationRecords.filter(
    (record) => record.bloodStatus === "deferred"
  ).length;

  const filteredParticipants = participants
    .filter((p) => (p.name || "").toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((p) => !selectedDonationStatus || p.donationOutcome === selectedDonationStatus)
    .filter((p) => {
      if (!selectedVerificationOutcome) return true;
      // Only donors whose blood was actually collected have a verification outcome at all
      if (p.donationOutcome === "not_collected") return false;
      return selectedVerificationOutcome === "deferred"
        ? p.verificationOutcome === "deferred"
        : p.verificationOutcome !== "deferred";
    })
    .filter((p) => !selectedBloodType || p.bloodType === selectedBloodType)
    .filter((p) => !selectedDonorType || p.donorType === selectedDonorType)
    .sort((a, b) => {
      switch (activeSort) {
        case "oldest":
          return parseInt(a.id.slice(1), 10) - parseInt(b.id.slice(1), 10);
        case "name-az":
          return a.name.localeCompare(b.name);
        case "name-za":
          return b.name.localeCompare(a.name);
        case "newest":
        default:
          return parseInt(b.id.slice(1), 10) - parseInt(a.id.slice(1), 10);
      }
    });

  const totalPages = Math.max(1, Math.ceil(filteredParticipants.length / ROWS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStart = (safeCurrentPage - 1) * ROWS_PER_PAGE;
  const pageEnd = pageStart + ROWS_PER_PAGE;
  const paginatedParticipants = filteredParticipants.slice(pageStart, pageEnd);

  useEffect(() => {
    function handleClickOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
      if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  // Adds a toast and auto-dismisses it a few seconds later — ToastContainer only removes toasts
  // on explicit dismiss, so this is what makes them disappear on their own.
  const pushToast = (toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => dismissToast(id), 4000);
  };

  // Starts the progress toast for a given export, then hands off to the shared ToastContainer
  // once "done". Progress is tracked via a plain local variable (not by reading `prev` inside a
  // functional setState updater) so there are no side effects living inside a state updater —
  // React Strict Mode double-invokes updater functions in dev specifically to catch that pattern,
  // which is what was causing the "Export Complete" toast to fire twice for one export.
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

  const handleConfirmExport = (payload) => {
    setIsExportModalOpen(false);

    const source =
      payload.scope === "filtered" ? filteredParticipants : participants;

    const headers = [
      "Donor ID", "Full Name", "Blood Type", "Donor Type", "Contact",
      "Municipality", "Barangay", "Attendance", "Donation Outcome",
      "Verification Outcome", "Total Donations", "Remarks",
    ];

    const rows = source.map((d) => [
      d.donorId || "—",
      d.name || "—",
      d.bloodType || "—",
      d.donorType ? titleCase(d.donorType) : "—",
      d.contact || "—",
      d.municipality || "—",
      d.barangay || "—",
      d.attendanceStatus ? titleCase(d.attendanceStatus) : "—",
      d.donationOutcome ? titleCase(d.donationOutcome) : "—",
      d.verificationOutcome ? titleCase(d.verificationOutcome) : "—",
      d.totalDonations ?? 0,
      d.remarks || "—",
    ]);

    const ext = payload.format === "pdf" ? "pdf" : "xlsx";
    downloadExport({
      format: payload.format,
      fileName: `${record.bloodType} Blood Type Needed Report.${ext}`,
      sheetName: "Request Participants",
      title: `${record.bloodType} Blood Type Needed — Request Report`,
      subtitle: `${
        payload.scope === "filtered" ? "Filtered participants" : "All participants"
      } · ${rows.length} donor${rows.length === 1 ? "" : "s"}`,
      orientation: "landscape",
      headers,
      rows,
    });

    pushToast({
      type: "success",
      title: "Export Complete",
      message: `${record.bloodType} request report has been downloaded.`,
    });
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1440px] mx-auto p-1">
      {/* STICKY TOP SECTION — header + drive info banner stay pinned while the table scrolls */}
      <div className="sticky top-0 z-30 bg-[#F8FAFC] flex flex-col gap-6 pb-1">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack || (() => navigate(-1))}
            className="w-11 h-11 flex items-center justify-center bg-transparent hover:opacity-75 transition-opacity cursor-pointer shrink-0"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="backChevronGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FF233D" />
                  <stop offset="47%" stopColor="#CB001D" />
                  <stop offset="100%" stopColor="#750000" />
                </linearGradient>
              </defs>
              <path d="M15 18l-6-6 6-6" stroke="url(#backChevronGradient)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-800">Request Record Details</h1>
            <p className="text-slate-400 text-sm mt-0.5 font-medium">
              Review archived participant records and request outcomes.
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsExportModalOpen(true)}
          style={{ background: RED_GRADIENT, borderRadius: "100px" }}
          className="px-5 py-2.5 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <FiDownload className="text-base" /> Export Request Report
        </button>
      </div>

      {/* REQUEST INFO BANNER */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col lg:flex-row">
        {/* Blood type panel */}
        <div
          className="relative w-full lg:w-80 shrink-0 flex flex-col items-center justify-center py-10 px-6"
          style={{ background: "linear-gradient(135deg, #FFFFFF 0%, #FFF8F9 40%, #FDEDEE 70%, #F8D9DE 100%)" }}
        >
          <span
            className="text-7xl font-black tracking-tight leading-none bg-clip-text text-transparent"
            style={{ backgroundImage: "linear-gradient(135deg, #600000 0%, #BD001B 51%, #C80017 100%)" }}
          >
            {record.bloodType}
          </span>
          <span
            className="text-xs font-black uppercase tracking-[0.2em] mt-3 bg-clip-text text-transparent"
            style={{ backgroundImage: "linear-gradient(135deg, #600000 0%, #BD001B 51%, #C80017 100%)" }}
          >
            Blood Type
          </span>
          <span className="absolute bottom-4 right-4 inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold bg-white border border-slate-100 shadow-sm">
            <span className={`w-1.5 h-1.5 rounded-full ${record.status === "cancelled" ? "bg-slate-400" : "bg-emerald-400"}`} />
            <span className={record.status === "cancelled" ? "text-slate-500" : "text-emerald-600"}>
              {record.status === "cancelled" ? "Cancelled" : "Fulfilled"}
            </span>
          </span>
        </div>

        {/* Info + stats */}
        <div className="flex-1 min-w-0 p-5 flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">{record.bloodType} Blood Type Needed</h2>
            <div className="mt-2 space-y-1.5">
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

          <div className="border-t border-slate-100 pt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <BannerStat iconSrc={RegisteredBlueIcon} value={registeredCount} label="Registered" tone="blue" />
            <BannerStat iconSrc={AttendedBlueIcon} value={attendedCount} label="Attended" tone="sky" />
            <BannerStat iconSrc={UnitsCollectedIcon} value={unitsCollectedCount} label="Successful Donations" tone="emerald" />
            <BannerStat icon={FiAlertTriangle} value={deferredCount} label="Deferred" tone="amber" />
          </div>
        </div>
      </div>
      </div>

      {/* PARTICIPANT RECORDS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-lg font-black text-slate-800 tracking-tight">Participant Records</h3>
          <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-xs font-black flex items-center justify-center">
            {participants.length}
          </span>
          <span className="text-[11px] font-bold px-3 py-1 rounded-full border border-slate-200 text-slate-400 bg-slate-50/60 whitespace-nowrap">
            Archived Record
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 text-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search participants..."
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 text-sm placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all font-medium w-56"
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
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                isFilterOpen || hasActiveFilters
                  ? "border-[#870013] ring-2 ring-[#870013]/10 text-[#870013] bg-white"
                  : "border-slate-200 hover:bg-slate-50 text-slate-600 bg-white"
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
                          <HiAdjustments className="text-base text-slate-400" /> Filters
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
                        onClick={() => setFilterStep("donationStatus")}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                      >
                        <span className={`flex items-center gap-2 ${selectedDonationStatus ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                          <FiDroplet className="text-sm text-slate-400 shrink-0" /> Donation Status
                        </span>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {selectedDonationStatus && (
                            <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                              {selectedDonationStatus === "collected" ? "Collected" : "Not Collected"}
                            </span>
                          )}
                          <FiChevronRight className="text-sm text-slate-300" />
                        </div>
                      </button>

                      <button
                        onClick={() => setFilterStep("verificationOutcome")}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                      >
                        <span className={`flex items-center gap-2 ${selectedVerificationOutcome ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                          <FiCheckCircle className="text-sm text-slate-400 shrink-0" /> Verification Outcome
                        </span>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {selectedVerificationOutcome && (
                            <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                              {selectedVerificationOutcome === "verified" ? "Verified" : "Deferred"}
                            </span>
                          )}
                          <FiChevronRight className="text-sm text-slate-300" />
                        </div>
                      </button>

                      <button
                        onClick={() => setFilterStep("bloodType")}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                      >
                        <span className={`flex items-center gap-2 ${selectedBloodType ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                          <FiDroplet className="text-sm text-slate-400 shrink-0" /> Blood Type
                        </span>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {selectedBloodType && (
                            <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                              {selectedBloodType}
                            </span>
                          )}
                          <FiChevronRight className="text-sm text-slate-300" />
                        </div>
                      </button>

                      <button
                        onClick={() => setFilterStep("donorType")}
                        className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold cursor-pointer"
                      >
                        <span className={`flex items-center gap-2 ${selectedDonorType ? "text-[#C8102E] font-bold" : "text-slate-700"}`}>
                          <FiUser className="text-sm text-slate-400 shrink-0" /> Donor Type
                        </span>
                        <div className="flex items-center gap-1.5 text-slate-400">
                          {selectedDonorType && (
                            <span className="text-[10px] bg-red-50 text-[#C8102E] font-bold px-1.5 py-0.5 rounded-full">
                              {selectedDonorType}
                            </span>
                          )}
                          <FiChevronRight className="text-sm text-slate-300" />
                        </div>
                      </button>
                    </div>
                  )}

                  {/* STEP: DONATION STATUS SUB-SELECTOR */}
                  {filterStep === "donationStatus" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Donation Status
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {[
                        { id: "collected", label: "Blood Collected" },
                        { id: "not_collected", label: "Blood Not Collected" },
                      ].map((opt) => {
                        const isSelected = selectedDonationStatus === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setSelectedDonationStatus(isSelected ? null : opt.id);
                              setFilterStep("menu");
                              setCurrentPage(1);
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {opt.label}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: VERIFICATION OUTCOME SUB-SELECTOR */}
                  {filterStep === "verificationOutcome" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Verification Outcome
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {[
                        { id: "verified", label: "Donation Verified" },
                        { id: "deferred", label: "Donation Deferred" },
                      ].map((opt) => {
                        const isSelected = selectedVerificationOutcome === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setSelectedVerificationOutcome(isSelected ? null : opt.id);
                              setFilterStep("menu");
                              setCurrentPage(1);
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {opt.label}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: BLOOD TYPE SUB-SELECTOR */}
                  {filterStep === "bloodType" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Blood Type
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {bloodTypeOptions.map((bt) => {
                        const isSelected = selectedBloodType === bt;
                        return (
                          <button
                            key={bt}
                            onClick={() => {
                              setSelectedBloodType(isSelected ? null : bt);
                              setFilterStep("menu");
                              setCurrentPage(1);
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {bt}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* STEP: DONOR TYPE SUB-SELECTOR */}
                  {filterStep === "donorType" && (
                    <div className="p-1.5 flex flex-col">
                      <div className="px-2 py-2 flex items-center justify-between border-b border-slate-50 mb-1">
                        <button
                          onClick={() => setFilterStep("menu")}
                          className="text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FiChevronLeft /> Donor Type
                        </button>
                        <button
                          onClick={() => setIsFilterOpen(false)}
                          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                        >
                          <FiX className="text-base" />
                        </button>
                      </div>
                      {donorTypeOptions.map((dt) => {
                        const isSelected = selectedDonorType === dt;
                        return (
                          <button
                            key={dt}
                            onClick={() => {
                              setSelectedDonorType(isSelected ? null : dt);
                              setFilterStep("menu");
                              setCurrentPage(1);
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {dt}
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
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                isSortOpen || activeSort !== "newest"
                  ? "border-[#870013] ring-2 ring-[#870013]/10 text-[#870013] bg-white"
                  : "border-slate-200 hover:bg-slate-50 text-slate-600 bg-white"
              }`}
            >
              <BiSortAlt2 className={`text-base ${isSortOpen || activeSort !== "newest" ? "text-[#870013]" : "text-slate-400"}`} /> Sort by
              <FiChevronDown className={`text-xs transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {isSortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 top-full mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden font-medium text-slate-700"
                >
                  <div className="p-1.5 flex flex-col">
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
                    {[
                      { id: "newest", label: "Newest First" },
                      { id: "oldest", label: "Oldest First" },
                      { id: "name-az", label: "Name (A-Z)" },
                      { id: "name-za", label: "Name (Z-A)" },
                    ].map((opt) => {
                      const isSelected = activeSort === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setActiveSort(opt.id);
                            setIsSortOpen(false);
                            setCurrentPage(1);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                            ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                        >
                          {opt.label}
                          {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="h-[600px] flex flex-col bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <table className="w-full text-left border-collapse table-fixed">
          <colgroup>
            <col style={{ width: "25%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "7%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "14%" }} />
            <col style={{ width: "13%" }} />
          </colgroup>
          <thead className="bg-white">
            <tr className="border-b border-slate-100 shadow-[0_1px_0_rgba(15,23,42,0.04)]">
              <th className="py-3.5 px-6 text-[11px] font-black uppercase tracking-wider text-slate-400">Full Name</th>
              <th className="py-3.5 px-3 text-[11px] font-black uppercase tracking-wider text-slate-400">Contact</th>
              <th className="py-3.5 px-3 text-[11px] font-black uppercase tracking-wider text-slate-400">Address</th>
              <th className="py-3.5 px-2 text-[11px] font-black uppercase tracking-wider text-slate-400 text-center">Blood Type</th>
              <th className="py-3.5 px-2 text-[11px] font-black uppercase tracking-wider text-slate-400 text-center">Donor Type</th>
              <th className="py-3.5 px-2 text-[11px] font-black uppercase tracking-wider text-slate-400 text-center">Total Donations</th>
              <th className="py-3.5 px-3 text-[11px] font-black uppercase tracking-wider text-slate-400 text-center">Donation Outcome</th>
              <th className="py-3.5 px-3 text-[11px] font-black uppercase tracking-wider text-slate-400">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm text-slate-600 font-medium">
            {paginatedParticipants.length > 0 ? (
              paginatedParticipants.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 px-6 font-semibold text-slate-700">
                    <div className="flex items-center gap-3">
                      {p.avatar ? (
                        <img src={p.avatar} alt={p.name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                      ) : (
                        <div
                          className="w-8 h-8 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm"
                          style={{ background: "linear-gradient(135deg, #6B0101 0%, #870013 51%, #C80017 100%)" }}
                        >
                          {p.initial}
                        </div>
                      )}
                      <span className="font-bold text-slate-700 break-words">{p.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-500 text-xs font-mono break-words">{p.contact}</td>
                  <td className="py-3 px-3 text-slate-500 text-xs">
                    <span className="block font-semibold text-slate-600">{p.municipality}</span>
                    <span className="block text-slate-400">{p.barangay}</span>
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap">
                    <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-black bg-red-50 text-red-600 border border-red-50/60">
                      {p.bloodType}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${DONOR_TYPE_STYLES[p.donorType] || "bg-slate-50 text-slate-500 border border-slate-100"}`}>
                      {p.donorType}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center whitespace-nowrap">
                    <span className="font-black text-slate-700 text-sm">{p.totalDonations}</span>
                    <span className="block text-[10px] text-slate-400 font-semibold">Donations</span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {p.donationOutcome === "collected" ? (
                      <span className="inline-flex items-center justify-center gap-1.5 text-emerald-600 text-xs font-bold whitespace-nowrap">
                        <img
                          src={CheckIconImg}
                          alt=""
                          className="w-3.5 h-3.5 object-contain shrink-0"
                        />
                        Blood Collected
                      </span>
                    ) : p.donationOutcome === "not_collected" ? (
                      <span className="inline-flex items-center justify-center gap-1.5 text-rose-600 text-xs font-bold whitespace-nowrap">
                        <img
                          src={CrossIconImg}
                          alt=""
                          className="w-3.5 h-3.5 object-contain shrink-0"
                        />
                        Blood Not Collected
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-slate-400 whitespace-nowrap">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    {p.donationOutcome === "not_collected" ? (
                      <span className="text-xs italic text-slate-400 font-semibold break-words">
                        {p.remark || "—"}
                      </span>
                    ) : p.verificationOutcome === "deferred" ? (
                      <span className="text-xs font-bold text-amber-600 whitespace-nowrap">
                        Donation Deferred
                      </span>
                    ) : p.verificationOutcome === "verified" ? (
                      <span className="text-xs font-bold text-emerald-600 whitespace-nowrap">
                        Donation Verified
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                        —
                      </span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="py-16 text-center text-sm text-slate-400 font-medium">
                  No participants match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>

        {/* PAGINATION FOOTER */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-100">
          <p className="text-xs text-slate-400 font-medium">
            Showing {filteredParticipants.length === 0 ? 0 : pageStart + 1}–{Math.min(pageEnd, filteredParticipants.length)} of {filteredParticipants.length} donors
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
              disabled={safeCurrentPage === 1}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <FiChevronLeft className="text-sm" />
            </button>
            <span className="text-xs font-bold text-slate-600 tabular-nums px-1">
              Page {safeCurrentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
              disabled={safeCurrentPage === totalPages}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <FiChevronRight className="text-sm" />
            </button>
          </div>
        </div>
      </div>

      {/* EXPORT REQUEST REPORT MODAL — same shared modal used from RequestBlood.jsx's per-request "Export Report" action */}
      <ExportRequestReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        driveTitle={`${record.bloodType} Blood Type Needed`}
        onExport={handleConfirmExport}
      />

      {/* SHARED TOAST SYSTEM — export progress card + "Export Complete" confirmations, one shared stack */}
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
    </div>
  );
}