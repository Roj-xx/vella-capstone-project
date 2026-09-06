import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiPlus,
  FiSearch,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiMapPin,
  FiCalendar,
  FiCheckCircle,
  FiXCircle,
  FiImage,
  FiCheck,
  FiDownload,
  FiX,
  FiUsers,
} from "react-icons/fi";
import { HiAdjustmentsHorizontal as HiAdjustments } from "react-icons/hi2";
import { BiSortAlt2 } from "react-icons/bi";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import { downloadExport, titleCase, formatDate as exportFormatDate } from "../lib/exportUtils";

// --- IMPORT THE WALK-IN MODAL COMPONENT ---
import AddWalkInParticipantModal from "../components/modals/DonationDrive/AddWalkInParticipant";
import MarkAbsenceModal from "../components/modals/DonationDrive/MarkAbsence";
import UpdateAttendanceModal from "../components/modals/DonationDrive/EditAttendance";
import UpdateVerificationModal from "../components/modals/DonationDrive/EditVerification";
import DeferDonationModal from "../components/modals/DonationDrive/DeferDonation";
import BloodNotCollectedModal from "../components/modals/DonationDrive/BloodNotCollected";
import ExportDriveReportModal from "../components/modals/DonationDrive/ExportDriveReport";
import ToastContainer from "../components/toast/ToastContainer";

// --- CUSTOM LOCAL ASSETS PATH MAP ---
import RegisteredIconImg from "../assets/images/Icons/RegisteredBlue-Icon.png";
import AttendedIconImg from "../assets/images/Icons/AttendedBlue-Icon.png";
import DonationsIconImg from "../assets/images/Icons/UnitsCollected-Icon.png";
import DeferredIconImg from "../assets/images/Icons/Abscence-Icon.png";
import VerifyActionIconImg from "../assets/images/Icons/VerifyAction-Icon.png";
import DeferIconImg from "../assets/images/Icons/Defer-Icon.png";
import DonationDeferredIconImg from "../assets/images/Icons/DonationDeferred-Icon.png";
import CheckIconImg from "../assets/images/Icons/Check-Icon.png";
import CrossIconImg from "../assets/images/Icons/Cross-Icon.png";
import EditBlackIconImg from "../assets/images/Icons/EditBlack-Icon.png";

// --- SAMPLE DONOR PROFILE PHOTOS ---
import SampleProfile1 from "../assets/images/SampleProfile1.png";
import SampleProfile2 from "../assets/images/SampleProfile2.webp";
import SampleProfile3 from "../assets/images/SampleProfile3.webp";
import SampleDriveImage from "../assets/images/SamplePicture1.png";
import PdfIconImg from "../assets/images/Icons/PDF-Icon.png";
import ExcelIconImg from "../assets/images/Icons/Excel-Icon.png";

// --- BRAND GRADIENT ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

const STATUS_CONFIG = {
  ongoing: { label: "On-Going", dot: "bg-emerald-400" },
  upcoming: { label: "Upcoming", dot: "bg-sky-400" },
  rescheduled: { label: "Rescheduled", dot: "bg-amber-400" },
  cancelled: { label: "Cancelled", dot: "bg-rose-400" },
};

const nowTimestamp = () =>
  new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

// --- ATTENDANCE STATUS CELL ---
const AttendanceStatusCell = ({ donor }) => {
  if (donor.status === "present") {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Present
        </span>
        <span className="text-[11px] text-slate-400 font-medium pl-3">{donor.markedAt}</span>
      </div>
    );
  }
  if (donor.status === "absent") {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-rose-500 text-xs font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Absent
        </span>
        <span className="text-[11px] text-slate-400 font-medium pl-3">{donor.markedAt}</span>
      </div>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" /> Pending
    </span>
  );
};

// --- EDITABLE DONATION STATUS CELL WITH SELECT DROPDOWN ---
const DonationStatusCell = ({ donor, onStatusChange, onRequestNotCollected }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function clickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", clickOutside);
    return () => document.removeEventListener("mousedown", clickOutside);
  }, []);

  const options = [
    {
      id: "pending",
      label: "Select Status",
      styles: "text-slate-400 font-semibold",
    },
    {
      id: "donated",
      label: "Blood Collected",
      icon: FiCheck,
      styles: "text-emerald-600",
    },
    {
      id: "not_donated",
      label: "Blood Not Collected",
      icon: FiX,
      styles: "text-rose-600",
    },
  ];

  const displayOpt = options.find((o) => o.id === donor.donationStatus) || options[0];
  const isUnset = donor.donationStatus === "pending";
  const DisplayIcon = displayOpt.icon;

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {isUnset ? (
        // Not yet set — plain text trigger, matching "Select Status" affordance
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors text-slate-400 hover:text-slate-600"
        >
          {displayOpt.label}
          <FiChevronDown className="text-xs opacity-70" />
        </button>
      ) : (
        // Already set — plain informational text + icon, with a separate pencil to edit
        <div className="inline-flex items-center gap-1.5">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${displayOpt.styles}`}>
            {DisplayIcon && <DisplayIcon className="text-sm shrink-0" />}
            {displayOpt.label}
          </span>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer shrink-0"
            title="Edit status"
          >
            <img src={EditBlackIconImg} alt="Edit" className="w-3.5 h-3.5 object-contain bg-transparent block shrink-0" />
          </button>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1 font-semibold"
          >
            {options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  setIsOpen(false);
                  if (opt.id === "not_donated") {
                    onRequestNotCollected(donor);
                  } else {
                    onStatusChange(donor.id, opt.id);
                  }
                }}
                className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                  donor.donationStatus === opt.id ? "bg-slate-50 font-black" : "hover:bg-slate-50 text-slate-700"
                }`}
              >
                {opt.icon && <opt.icon className={`text-sm shrink-0 ${opt.styles}`} />}
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- ACTIONS CELL ---
const ActionsCell = ({ donor, activeTab, onActionNeeded, onMarkPresent, onMarkAbsent, onVerifyDonation, onDeferDonation, onEditVerification, onEditAttendance }) => {
  // Unverified donors (no verified donor profile yet) cannot be marked
  // present/absent — admins must verify them first in Manage Donors.
  if (!donor.isVerified) {
    return (
      <div className="flex items-center justify-end">
        <button
          onClick={onActionNeeded}
          className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-300 text-amber-700 hover:bg-amber-100 text-xs font-bold whitespace-nowrap shadow-sm transition-colors cursor-pointer"
          title="Verify this donor's profile in Manage Donors first"
        >
          Action Needed
        </button>
      </div>
    );
  }
  if (activeTab === "verification") {
    if (donor.donationStatus === "pending") {
      return (
        <div className="flex items-center justify-end text-right">
          <span className="text-xs italic text-slate-400 font-semibold pr-1">
            No Action
          </span>
        </div>
      );
    }

    if (donor.donationStatus === "not_donated") {
      return (
        <div className="flex items-center justify-end text-right">
          <span
            className="text-xs italic text-slate-400 font-semibold pr-1 truncate max-w-[200px]"
            title={donor.remarks || undefined}
          >
            {donor.remarks?.trim() || "No Action"}
          </span>
        </div>
      );
    }

    if (
      donor.verificationOutcome === "verified" ||
      donor.verificationOutcome === "deferred"
    ) {
      return (
        <div className="flex items-center justify-end gap-3 whitespace-nowrap">
          <span
            className={`text-xs italic font-bold ${
              donor.verificationOutcome === "verified"
                ? "text-emerald-600"
                : "text-amber-700"
            }`}
          >
            {donor.verificationOutcome === "verified"
              ? "Donation Verified"
              : "Donation Deferred"}
          </span>

          <button
            onClick={() => onEditVerification(donor)}
            className="opacity-70 hover:opacity-100 transition-opacity cursor-pointer p-1"
          >
            <img
              src={EditBlackIconImg}
              alt="Edit"
              className="w-3.5 h-3.5 object-contain"
            />
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={() => onDeferDonation(donor)}
          className="px-3 py-1.5 rounded-full bg-amber-50/50 border border-amber-200 text-amber-700 hover:bg-amber-100/80 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shadow-sm"
        >
          <img
            src={DeferIconImg}
            alt="Defer"
            className="w-3.5 h-3.5 object-contain"
          />
          Defer
        </button>

        <button
          onClick={() => onVerifyDonation(donor.id)}
          style={{ background: RED_GRADIENT }}
          className="px-4 py-1.5 rounded-full text-white text-xs font-bold flex items-center gap-1 shadow-md hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
        >
          <img
            src={VerifyActionIconImg}
            alt="Verify"
            className="w-3.5 h-3.5 object-contain filter brightness-0 invert"
          />
          Verify
        </button>
      </div>
    );
  }

  if (donor.status === "joined" || donor.status === "pending") {
    return (
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={() => onMarkPresent(donor.id)}
          className="px-3 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
        >
          <FiCheck className="text-sm" /> Mark Present
        </button>
        <button
          onClick={() => onMarkAbsent(donor)}
          className="px-3 py-1.5 rounded-full bg-white border border-rose-200 text-rose-500 hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
        >
          Mark Absent
        </button>
      </div>
    );
  }
  if (donor.status === "absent") {
    return (
      <div className="flex items-center justify-end gap-3 whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5 italic text-slate-500 text-xs font-semibold">
          <img src={CrossIconImg} alt="" className="w-3.5 h-3.5 object-contain bg-transparent" /> Attendance Closed
        </span>
        <button 
          onClick={() => onEditAttendance(donor)}
          className="opacity-70 hover:opacity-100 transition-opacity cursor-pointer p-1 flex items-center justify-center bg-transparent border-none outline-none"
        >
          <img src={EditBlackIconImg} alt="Edit" className="w-3.5 h-3.5 object-contain bg-transparent block shrink-0" />
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-end gap-3 whitespace-nowrap">
      <span className="inline-flex items-center gap-1.5 italic text-slate-500 text-xs font-semibold">
        <img src={CheckIconImg} alt="" className="w-3.5 h-3.5 object-contain bg-transparent" /> Ready for Verification
      </span>
      <button 
        onClick={() => onEditAttendance(donor)}
        className="opacity-70 hover:opacity-100 transition-opacity cursor-pointer p-1 flex items-center justify-center bg-transparent border-none outline-none"
      >
        <img src={EditBlackIconImg} alt="Edit" className="w-3.5 h-3.5 object-contain bg-transparent block shrink-0" />
      </button>
    </div>
  );
};

// --- SLOT CAPACITY DONUT ---
// --- SIDEBAR STAT CELL (used inside the merged drive info card's 2x2 grid) ---
const DriveStatCell = ({ icon, value, label, iconBg, borderClasses }) => (
  <div className={`p-3 border-slate-100 ${borderClasses}`}>
    <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 ${iconBg}`}>
      <img src={icon} alt={label} className="w-4 h-4 object-contain" />
    </div>
    <p className="text-xl font-black text-slate-800 leading-none">{value}</p>
    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">{label}</p>
  </div>
);

// --- PARTICIPANT DETAILS PANEL (empty state + selected state) ---
const ParticipantDetailsRow = ({ label, value, valueClassName = "text-slate-700" }) => (
  <div className="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0">
    <span className="text-xs font-semibold text-slate-400">{label}</span>
    <span className={`text-xs font-bold text-right ${valueClassName}`}>{value}</span>
  </div>
);

const ParticipantDetailsCard = ({ donor, onClear }) => {
  if (!donor) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col items-center justify-center text-center py-8 px-6">
        <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mb-3.5">
          <FiUsers className="text-lg text-slate-300" />
        </div>
        <p className="text-sm font-bold text-slate-800">No Participant Selected</p>
        <p className="text-xs text-slate-400 font-medium mt-1 leading-relaxed">
          Click a row to view full details and record attendance.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
      <div className="flex items-start gap-3 p-3.5 bg-red-50/60 border-b-2 border-[#C8102E]">
        <div className="relative shrink-0">
          {donor.avatar ? (
            <img src={donor.avatar} alt={donor.name} className="w-10 h-10 rounded-full object-cover shadow-sm" />
          ) : (
            <div
              className="w-10 h-10 rounded-full text-white flex items-center justify-center text-xs font-bold shadow-sm"
              style={{ background: "linear-gradient(135deg, #6B0101 0%, #870013 51%, #C80017 100%)" }}
            >
              {donor.initial}
            </div>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
            <FiCheck className="text-white text-[7px] stroke-[4]" />
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-800 truncate">{donor.name}</p>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">{donor.code}</p>
        </div>
        <button
          onClick={onClear}
          className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer shrink-0"
        >
          <FiX className="text-base" />
        </button>
      </div>
      <div className="px-4">
        <ParticipantDetailsRow label="Contact" value={donor.contact} />
        <ParticipantDetailsRow label="Address" value={`${donor.barangay}, ${donor.municipality}`} />
        <ParticipantDetailsRow label="Blood Type" value={donor.bloodType} valueClassName="text-[#C8102E]" />
        <ParticipantDetailsRow label="Donor Type" value={donor.donorType} />
        <ParticipantDetailsRow label="Verified" value={`${donor.totalDonations} donations`} />
      </div>
    </div>
  );
};

// --- DRIVE INFO CARD — banner + info + linear capacity bar + 2x2 stats, all one card ---
const DriveInfoCard = ({ drive }) => {
  const config = STATUS_CONFIG[drive.status] || STATUS_CONFIG.upcoming;
  const percent = Math.round((drive.slotsFilled / drive.capacity) * 100);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
      {/* Banner */}
      <div className="relative h-28 shrink-0 overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200">
        {drive.image ? (
          <img src={drive.image} alt={drive.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <FiImage className="w-6 h-6" />
          </div>
        )}
        <div
          className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
          style={{ background: "linear-gradient(to bottom, transparent 0%, rgba(255,27,27,0.02) 62%, #7B000C 94%, #7B000C 100%)" }}
        />
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold text-white backdrop-blur-md border border-white/40 shadow-[0_4px_16px_rgba(0,0,0,0.15)]">
          <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
          {config.label}
        </span>
      </div>

      {/* Title, location, date/time + capacity bar (pink-tinted section) */}
      <div className="bg-red-50/50 p-3.5">
        <h3 className="text-sm font-bold text-slate-800 leading-snug line-clamp-2">{drive.title}</h3>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1.5">
          <FiMapPin className="text-slate-400 shrink-0" />
          <span className="font-bold text-slate-700">{drive.location.split(" - ")[0]}</span> - {drive.location.split(" - ")[1]}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1">
          <FiCalendar className="text-slate-400 shrink-0" />
          {drive.date} • {drive.time}
        </div>

        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mt-3 mb-1.5">
          <span className="flex items-center gap-1">
            <FiUsers className="text-slate-400" /> {drive.slotsFilled} / {drive.capacity}
          </span>
          <span className="text-slate-400">{percent}%</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-red-100 overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${percent}%`, background: RED_GRADIENT }} />
        </div>
      </div>

      {/* 2x2 stats grid — merged into the same card, divided by hairlines like the reference */}
      <div className="grid grid-cols-2">
        <DriveStatCell icon={RegisteredIconImg} value={drive.registered} label="Registered" iconBg="bg-sky-50" borderClasses="border-r border-b" />
        <DriveStatCell icon={AttendedIconImg} value={drive.attended} label="Attended" iconBg="bg-sky-50" borderClasses="border-b" />
        <DriveStatCell icon={DonationsIconImg} value={drive.donations} label="Units Collected" iconBg="bg-emerald-50" borderClasses="border-r" />
        <DriveStatCell icon={DeferredIconImg} value={drive.deferred} label="Deferred" iconBg="bg-amber-50" borderClasses="" />
      </div>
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

export default function ManageDrives() {
  const { driveId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("attendance");
  const [searchQuery, setSearchQuery] = useState("");
  const [roster, setRoster] = useState([]);
  const [selectedDonorId, setSelectedDonorId] = useState(null);

  const [drive, setDrive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [participantsLoading, setParticipantsLoading] = useState(true);

  const DRIVE_DATA = drive
  ? {
      title: drive.title,
      location: `${drive.municipality} - ${drive.venue}`,
      date: drive.driveDate,
      time: `${drive.startTime} - ${drive.endTime}`,
      status: drive.status,
      image: drive.bannerImage,
      capacity: drive.targetDonors || 0,
      slotsFilled: drive.registeredCount || 0,
      registered: drive.registeredCount || 0,
      attended: drive.attendanceCount || 0,
      donations: drive.successfulDonationCount || 0,
      deferred: roster.filter(
        (d) => d.verificationOutcome === "deferred"
      ).length,
    }
  : null;

  useEffect(() => {
    const fetchDrive = async () => {
      try {
        const response = await api.get(`/donation-drives/${driveId}`);

        if (response.data?.success) {
          setDrive(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch donation drive:", error);
      } finally {
        setLoading(false);
      }
    };

    if (driveId) {
      fetchDrive();
    }
  }, [driveId]);

  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        setParticipantsLoading(true);

        const [participantsRes, donorsRes] = await Promise.all([
          api.get(`/donation-drives/${driveId}/participants`),
          // Fetch ALL donor applications (not just verified) — unverified
          // users who joined a drive have temporary/placeholder donor docs,
          // so their profile + donorStatus must resolve too.
          api.get(`/donor-applications`),
        ]);

        if (participantsRes.data?.success) {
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

            return {
              id: participant.participantId,
              participantId: participant.participantId,
              driveId: participant.driveId,
              donorUid: participant.donorUid,
              donorId: participant.donorId,

              name:
                profile.fullName ||
                participant.donorId ||
                "Unverified Donor",

              isVerified:
                (donorApp.donorStatus || "") === "verified",

              donorStatus:
                donorApp.donorStatus || "incomplete",

              avatar:
                profile.profileImage ||
                profile.photoUrl ||
                "",

              initial:
                getInitials(
                  profile.fullName ||
                  participant.donorId
                ),

              contact:
                profile.mobileNumber ||
                profile.phone ||
                "",

              barangay:
                profile.barangay ||
                "",

              municipality:
                profile.municipality ||
                "",

              donorType:
                donorInfo.donorType ||
                "",

              totalDonations:
                donorApp.totalDonations ||
                0,

              bloodType:
                donorInfo.bloodType ||
                "",

              sex:
                profile.gender ||
                "",

              status:
                participant.attendanceStatus ||
                "joined",

              donationStatus:
                participant.donationStatus ||
                "pending",

              verificationOutcome:
                participant.verificationOutcome ||
                null,

              remarks:
                participant.remarks ||
                "",

              joinedAt:
                participant.joinedAt ||
                null,
            };
          });

          setRoster(mappedParticipants);
        }
      } catch (error) {
        console.error(
          "Failed to fetch drive participants:",
          error
        );
      } finally {
        setParticipantsLoading(false);
      }
    };

    if (driveId) {
      fetchParticipants();
    }
  }, [driveId]);

  // --- MODAL SYSTEM STATE ---
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState(null); // { format, fileName, progress } | null
  const [absenceTarget, setAbsenceTarget] = useState(null); // donor pending absence confirmation
  const [editAttendanceTarget, setEditAttendanceTarget] = useState(null); // donor pending attendance edit
  const [editVerificationTarget, setEditVerificationTarget] = useState(null); // donor pending verification edit
  const [deferTarget, setDeferTarget] = useState(null); // donor pending defer confirmation
  const [notCollectedTarget, setNotCollectedTarget] = useState(null); // donor pending "Bag Not Collected" confirmation

  // --- TOAST NOTIFICATIONS ---
  const [toasts, setToasts] = useState([]);
  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
  // Adds a toast and auto-dismisses it a few seconds later — ToastContainer only removes
  // toasts on explicit dismiss, so this is what makes them disappear on their own.
  const pushToast = (variant, title, message, icon) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, variant, title, message, icon }]);
    setTimeout(() => dismissToast(id), 4000);
  };

  // --- EXPORT PROGRESS SIMULATION ---
  // Self-scheduling effect: each tick nudges progress forward and re-runs itself via the
  // `exportProgress` dependency, until it hits 100%, then fires the success toast and clears.
  useEffect(() => {
    if (!exportProgress) return;
    if (exportProgress.progress >= 100) {
      const doneTimer = setTimeout(() => {
        pushToast("success", "Report Exported", `The drive report has been exported as a ${exportProgress.format === "pdf" ? "PDF" : "Excel"} file.`);
        setExportProgress(null);
      }, 500);
      return () => clearTimeout(doneTimer);
    }
    const tick = setTimeout(() => {
      setExportProgress((prev) => (prev ? { ...prev, progress: Math.min(prev.progress + 12 + Math.random() * 10, 100) } : prev));
    }, 220);
    return () => clearTimeout(tick);
  }, [exportProgress]);

  // --- FILTER SYSTEM STATE ---
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(null); 
  const filterRef = useRef(null);
  // Verification tab has two filter categories, drilled into from a main menu (per the reference design)
  const [filterView, setFilterView] = useState("menu"); // "menu" | "donationStatus" | "verificationOutcome"
  const [selectedDonationStatus, setSelectedDonationStatus] = useState(null); 
  const [selectedVerificationOutcome, setSelectedVerificationOutcome] = useState(null); // null | "pending" | "verified" | "deferred"

  // --- SORT SYSTEM STATE ---
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [activeSort, setActiveSort] = useState("newest");

  const [currentPage, setCurrentPage] = useState(1);
  const ROWS_PER_PAGE = 8;
  const sortRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (filterRef.current && !filterRef.current.contains(event.target)) setIsFilterOpen(false);
      if (sortRef.current && !sortRef.current.contains(event.target)) setIsSortOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkPresent = async (id) => {
    const donor = roster.find((d) => d.id === id);

    if (!donor) return;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${donor.donorUid}/attendance`,
        {
          attendanceStatus: "present",
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to update attendance."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                status: "present",
                markedAt: nowTimestamp(),
              }
            : d
        )
      );

      pushToast(
        "success",
        "Participant Marked as Present",
        `${donor.name} has been marked as present.`
      );
    } catch (error) {
      console.error("Failed to mark participant present:", error);

      pushToast(
        "error",
        "Update Failed",
        error.response?.data?.message ||
          "Unable to update participant attendance."
      );
    }
  };

  const handleMarkAbsent = async (id) => {
    const donor = roster.find((d) => d.id === id);

    if (!donor) return;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${donor.donorUid}/attendance`,
        {
          attendanceStatus: "absent",
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to update attendance."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                status: "absent",
                markedAt: nowTimestamp(),
              }
            : d
        )
      );

      pushToast(
        "error",
        "Participant Marked as Absent",
        `${donor.name} has been marked as absent.`
      );
    } catch (error) {
      console.error("Failed to mark participant absent:", error);

      pushToast(
        "error",
        "Update Failed",
        error.response?.data?.message ||
          "Unable to update participant attendance."
      );
    }
  };
  // Opens the confirmation modal instead of marking absent immediately
  const handleRequestMarkAbsent = (donor) => setAbsenceTarget(donor);

  const handleConfirmMarkAbsent = () => {
    if (absenceTarget) {
      handleMarkAbsent(absenceTarget.id);
      pushToast("error", "Participant Marked as Absent", `${absenceTarget.name} has been marked as absent`, "x");
    }
    setAbsenceTarget(null);
  };

  // Opens the "Update Attendance" modal for a donor already marked present/absent
  const handleRequestEditAttendance = (donor) => setEditAttendanceTarget(donor);

  const handleSaveEditAttendance = async (newStatus) => {
    if (!editAttendanceTarget) return;

    const donor = editAttendanceTarget;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${donor.donorUid}/attendance`,
        {
          attendanceStatus: newStatus,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to update attendance."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === donor.id
            ? {
                ...d,
                status: newStatus,
                markedAt: nowTimestamp(),
              }
            : d
        )
      );

      pushToast(
        "success",
        "Attendance Updated",
        `${donor.name}'s attendance has been updated.`
      );
    } catch (error) {
      console.error("Failed to update attendance:", error);

      pushToast(
        "error",
        "Update Failed",
        error.response?.data?.message ||
          "Unable to update participant attendance."
      );
    } finally {
      setEditAttendanceTarget(null);
    }
  };

  const handleVerifyDonation = async (id) => {
    const donor = roster.find((d) => d.id === id);

    if (!donor?.donorUid) return;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${donor.donorUid}/blood-status`,
        {
          bloodStatus: "verified",
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to verify donation."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                donationStatus: "donated",
                verificationOutcome: "verified",
              }
            : d
        )
      );

      pushToast(
        "success",
        "Donation Verified",
        `${donor.name}'s donation has been successfully verified.`
      );
    } catch (error) {
      console.error("Failed to verify donation:", error);

      pushToast(
        "error",
        "Verification Failed",
        error.response?.data?.message ||
          "Failed to verify the donation."
      );
    }
  };
  // Opens the "Defer Donation" confirmation modal instead of deferring immediately
  const handleRequestDeferDonation = (donor) => setDeferTarget(donor);

  const handleConfirmDeferDonation = async ({ remarks }) => {
    if (!deferTarget) return;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${deferTarget.donorUid}/blood-status`,
        {
          bloodStatus: "deferred",
          remarks,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to defer donation."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === deferTarget.id
            ? {
                ...d,
                donationStatus: "not_donated",
                verificationOutcome: "deferred",
                remarks,
              }
            : d
        )
      );

      pushToast(
        "warning",
        "Donation Deferred",
        `${deferTarget.name}'s donation has been marked as deferred.`
      );
    } catch (error) {
      console.error("Failed to defer donation:", error);

      pushToast(
        "error",
        "Failed to Defer Donation",
        error.response?.data?.message ||
          "Unable to update the donation verification."
      );
    }

    setDeferTarget(null);
  };

  const handleDonationStatusChange = async (id, donationStatus) => {
    const donor = roster.find((d) => d.id === id);

    if (!donor) return;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${donor.donorUid}/donation`,
        {
          donationStatus,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to update donation status."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                donationStatus,
                verificationOutcome:
                  donationStatus === "not_donated"
                    ? null
                    : d.verificationOutcome,
              }
            : d
        )
      );

      pushToast(
        "success",
        "Donation Status Updated",
        `${donor.name}'s donation status has been updated.`
      );
    } catch (error) {
      console.error("Failed to update donation status:", error);

      pushToast(
        "error",
        "Update Failed",
        error.response?.data?.message ||
          "Unable to update the donation status."
      );
    }
  };

  // Opens the "Blood Not Collected" confirmation modal instead of applying it immediately
  const handleRequestNotCollected = (donor) => setNotCollectedTarget(donor);

  const handleConfirmNotCollected = async ({ remarks }) => {
    if (!notCollectedTarget) return;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${notCollectedTarget.donorUid}/donation`,
        {
          donationStatus: "not_donated",
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to update donation status."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === notCollectedTarget.id
            ? {
                ...d,
                donationStatus: "not_donated",
                verificationOutcome: null,
                remarks,
              }
            : d
        )
      );

      pushToast(
        "error",
        "Blood Not Collected",
        `${notCollectedTarget.name}'s donation has been marked as not collected.`,
        "x"
      );
    } catch (error) {
      console.error("Failed to mark blood as not collected:", error);

      pushToast(
        "error",
        "Update Failed",
        error.response?.data?.message ||
          "Unable to update the donation status."
      );
    } finally {
      setNotCollectedTarget(null);
    }
  };

  // Opens the "Update Verification" modal for a donor already verified/deferred
  const handleRequestEditVerification = (donor) => setEditVerificationTarget(donor);

  const handleSaveEditVerification = async ({ outcome, remarks }) => {
    if (!editVerificationTarget) return;

    const donor = editVerificationTarget;

    try {
      const response = await api.patch(
        `/donation-drives/${driveId}/participants/${donor.donorUid}/blood-status`,
        {
          bloodStatus: outcome,
          remarks,
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Failed to update verification."
        );
      }

      setRoster((prev) =>
        prev.map((d) =>
          d.id === donor.id
            ? {
                ...d,
                verificationOutcome: outcome,
                remarks: remarks || "",
              }
            : d
        )
      );

      setEditVerificationTarget(null);

      pushToast(
        "success",
        "Verification Updated",
        `${donor.name}'s verification status has been updated.`
      );
    } catch (error) {
      console.error("Failed to update verification:", error);

      pushToast(
        "error",
        "Update Failed",
        error.response?.data?.message ||
          error.message ||
          "Unable to update verification."
      );
    }
  };

  const statusOptions = [
    { id: "pending", label: "Pending" },
    { id: "present", label: "Present" },
    { id: "absent", label: "Absent" },
  ];

  // --- Verification tab's two nested filter categories (per the reference design) ---
  const donationStatusFilterOptions = [
    { id: "donated", label: "Blood Collected" },
    { id: "not_donated", label: "Blood Not Collected" },
  ];
  const verificationOutcomeFilterOptions = [
    { id: "pending", label: "Pending" },
    { id: "verified", label: "Donation Verified" },
    { id: "deferred", label: "Donation Deferred" },
  ];

  const sortOptions = [
    { id: "newest", label: "Newest First" },
    { id: "oldest", label: "Oldest First" },
    { id: "name-az", label: "Name (A-Z)" },
    { id: "name-za", label: "Name (Z-A)" },
  ];

  const getActiveSortLabel = () => sortOptions.find((o) => o.id === activeSort)?.label || "Sort by";

  const isFilterActive = !!(selectedStatus || selectedDonationStatus || selectedVerificationOutcome);
  const isSortActive = activeSort !== "newest";

  const filteredRoster = roster
    .filter((d) => (d.name || "").toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((d) => activeTab !== "attendance" || !selectedStatus || d.status === selectedStatus)
    .filter(
      (d) =>
        activeTab !== "verification" ||
        d.status === "present"
    )
    .filter(
      (d) =>
        activeTab !== "verification" ||
        !selectedDonationStatus ||
        d.donationStatus === selectedDonationStatus
    )
    .filter((d) => {
      if (activeTab !== "verification" || !selectedVerificationOutcome) return true;
      return selectedVerificationOutcome === "pending"
        ? !d.verificationOutcome
        : d.verificationOutcome === selectedVerificationOutcome;
    })
    .sort((a, b) => {
      switch (activeSort) {
        case "oldest":
          return (
            new Date(a.joinedAt?.toDate?.() || a.joinedAt || 0) -
            new Date(b.joinedAt?.toDate?.() || b.joinedAt || 0)
          );

        case "name-za":
          return (b.name || "").localeCompare(a.name || "");

        case "name-az":
          return (a.name || "").localeCompare(b.name || "");

        case "newest":
        default:
          return (
            new Date(b.joinedAt?.toDate?.() || b.joinedAt || 0) -
            new Date(a.joinedAt?.toDate?.() || a.joinedAt || 0)
          );
      }
    });

  const selectedDonor = roster.find((d) => d.id === selectedDonorId) || null;

  const verificationCount = roster.filter((d) => d.status === "present").length;

  const totalPages = Math.max(1, Math.ceil(filteredRoster.length / ROWS_PER_PAGE));

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, selectedStatus, selectedDonationStatus, selectedVerificationOutcome, activeSort]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages, currentPage]);

  const paginatedRoster = filteredRoster.slice(
    (currentPage - 1) * ROWS_PER_PAGE,
    currentPage * ROWS_PER_PAGE
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-2 font-['Google_Sans',_sans-serif] font-medium max-w-[1440px] mx-auto p-1"
    >
        
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* --- MAIN TABLES AND TOOLS CONTENT --- */}
        <div className="flex-1 min-w-0 w-full space-y-2">

          {/* HEADER ROW */}
          <div>
            <div className="flex items-center gap-2">
              <Link
                to="/system-user/drives"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#C8102E] hover:bg-red-50/60 transition-all shrink-0"
              >
                <FiChevronLeft className="w-5 h-5" strokeWidth={2.5} />
              </Link>
              <h1 className="text-3xl font-bold tracking-tight text-slate-800">Manage Drives</h1>
            </div>
            <p className="text-slate-400 text-sm mt-0.5 font-medium pl-10">
              Manage participant attendance, walk-ins, and donation verification.
            </p>
          </div>

          <div className="relative z-30 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-full bg-white border border-slate-200 p-1 shadow-sm">
              <button
                onClick={() => setActiveTab("attendance")}
                className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold transition-colors cursor-pointer whitespace-nowrap
                  ${
                    activeTab === "attendance"
                      ? "text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
              >
                {activeTab === "attendance" && (
                  <motion.span
                    layoutId="manageDriveTabPill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full shadow-md"
                    style={{ background: RED_GRADIENT }}
                  />
                )}
                <span className="relative z-10">Attendance</span>
                <span
                  className={`relative z-10 min-w-[20px] px-1.5 py-0.5 rounded-full text-[11px] font-black text-center ${
                    activeTab === "attendance" ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {roster.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("verification")}
                className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-bold transition-colors cursor-pointer whitespace-nowrap
                  ${
                    activeTab === "verification"
                      ? "text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
              >
                {activeTab === "verification" && (
                  <motion.span
                    layoutId="manageDriveTabPill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full shadow-md"
                    style={{ background: RED_GRADIENT }}
                  />
                )}
                <span className="relative z-10">Verification</span>
                <span
                  className={`relative z-10 min-w-[20px] px-1.5 py-0.5 rounded-full text-[11px] font-black text-center ${
                    activeTab === "verification" ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {verificationCount}
                </span>
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-center w-full xl:w-auto">
              <div className="relative w-full sm:w-56">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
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
                  {isFilterOpen && activeTab === "verification" && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-full mt-2 w-[230px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 font-medium text-slate-700"
                    >
                      {filterView === "menu" && (
                        <>
                          <div className="px-3 py-2 flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-800">Filters</span>
                            <button
                              onClick={() => setIsFilterOpen(false)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <FiX className="text-sm" />
                            </button>
                          </div>
                          <div className="h-px bg-slate-100 mx-1 mb-1" />
                          <button
                            onClick={() => setFilterView("donationStatus")}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors
                              ${selectedDonationStatus ? "text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-700"}`}
                          >
                            Donation Status
                            <FiChevronRight className="text-sm text-slate-400" />
                          </button>
                          <button
                            onClick={() => setFilterView("verificationOutcome")}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors
                              ${selectedVerificationOutcome ? "text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-700"}`}
                          >
                            Verification Outcome
                            <FiChevronRight className="text-sm text-slate-400" />
                          </button>
                        </>
                      )}

                      {filterView === "donationStatus" && (
                        <>
                          <div className="px-1 py-2 flex items-center gap-2">
                            <button
                              onClick={() => setFilterView("menu")}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                            >
                              <FiChevronLeft className="text-sm" />
                            </button>
                            <span className="text-sm font-bold text-slate-800 flex-1">Donation Status</span>
                            <button
                              onClick={() => setIsFilterOpen(false)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <FiX className="text-sm" />
                            </button>
                          </div>
                          <div className="h-px bg-slate-100 mx-1 mb-1" />
                          {donationStatusFilterOptions.map((opt) => {
                            const isSelected = selectedDonationStatus === opt.id;
                            return (
                              <button
                                key={opt.id}
                                onClick={() => setSelectedDonationStatus(isSelected ? null : opt.id)}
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

                      {filterView === "verificationOutcome" && (
                        <>
                          <div className="px-1 py-2 flex items-center gap-2">
                            <button
                              onClick={() => setFilterView("menu")}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                            >
                              <FiChevronLeft className="text-sm" />
                            </button>
                            <span className="text-sm font-bold text-slate-800 flex-1">Verification Outcome</span>
                            <button
                              onClick={() => setIsFilterOpen(false)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <FiX className="text-sm" />
                            </button>
                          </div>
                          <div className="h-px bg-slate-100 mx-1 mb-1" />
                          {verificationOutcomeFilterOptions.map((opt) => {
                            const isSelected = selectedVerificationOutcome === opt.id;
                            return (
                              <button
                                key={opt.id}
                                onClick={() => setSelectedVerificationOutcome(isSelected ? null : opt.id)}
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
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {isFilterOpen && activeTab !== "verification" && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-full mt-2 w-[200px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5 font-medium text-slate-700"
                    >
                      <div className="px-3 py-2 flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Status</span>
                        {selectedStatus && (
                          <button
                            onClick={() => setSelectedStatus(null)}
                            className="text-[#C8102E] text-xs font-bold hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {statusOptions.map((opt) => {
                        const isSelected = selectedStatus === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => setSelectedStatus(isSelected ? null : opt.id)}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                              ${isSelected ? "bg-red-50 text-[#C8102E] font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                          >
                            {opt.label}
                            {isSelected && <FiCheck className="text-[#C8102E] text-sm stroke-[3]" />}
                          </button>
                        );
                      })}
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
                  {getActiveSortLabel()}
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

          {/* MAIN DATA TABLE VIEW */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative z-0 bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden"
            >
            <div className="overflow-x-hidden min-h-[570px]">
              <table className="w-full text-left border-collapse table-fixed">
                <colgroup>
                  <col style={{ width: "38%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "26%" }} />
                </colgroup>
                <thead className="sticky top-0 z-30 bg-white">
                  <tr className="bg-white text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100 shadow-[0_1px_0_rgba(15,23,42,0.04)]">
                    <th className="sticky left-0 top-0 z-40 bg-white py-3.5 px-5 font-bold border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">Full Name</th>
                    <th className="py-3.5 px-2 font-bold text-center whitespace-nowrap">Blood Type</th>
                    <th className="py-3.5 px-2 font-bold whitespace-nowrap">
                      {activeTab === "verification" ? "Donation Status" : "Status"}
                    </th>
                    <th className="py-3.5 px-5 font-bold text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px] text-slate-600 font-medium">
                  {filteredRoster.length > 0 ? (
                    paginatedRoster.map((donor) => (
                      <tr
                        key={donor.id}
                        onClick={() => setSelectedDonorId(donor.id)}
                        className={`transition-colors group cursor-pointer ${
                          selectedDonorId === donor.id ? "bg-red-50/60 hover:bg-red-50/60" : "hover:bg-slate-50/50"
                        }`}
                      >
                        <td className={`sticky left-0 z-20 transition-colors py-4 px-5 font-semibold text-slate-700 border-r border-slate-100/80 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] ${
                          selectedDonorId === donor.id ? "bg-red-50/60 group-hover:bg-red-50/60" : "bg-white group-hover:bg-[#f8fafc]"
                        }`}>
                          <div className="flex items-center gap-2.5 min-w-0">
                            {donor.avatar ? (
                              <img
                                src={donor.avatar}
                                alt={donor.name}
                                className="w-8 h-8 rounded-full object-cover shrink-0 shadow-sm"
                              />
                            ) : (
                              <div
                                className="w-8 h-8 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm"
                                style={{ background: "linear-gradient(135deg, #6B0101 0%, #870013 51%, #C80017 100%)" }}
                              >
                                {donor.initial}
                              </div>
                            )}
                            <div className="flex flex-col items-start gap-0.5 leading-tight min-w-0">
                              <span className="truncate w-full font-bold text-slate-700">{donor.name}</span>
                              <span className="text-[11px] text-slate-400 font-bold tracking-wide">{donor.sex}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-2 text-center whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-black bg-red-50 text-red-600 border border-red-50/60">
                            {donor.bloodType}
                          </span>
                        </td>
                        <td className="py-4 px-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {activeTab === "verification" ? (
                            <DonationStatusCell donor={donor} onStatusChange={handleDonationStatusChange} onRequestNotCollected={handleRequestNotCollected} />
                          ) : (
                            <AttendanceStatusCell donor={donor} />
                          )}
                        </td>
                        <td className="py-4 px-5 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                          <ActionsCell 
                            donor={donor} 
                            activeTab={activeTab}
                            onActionNeeded={() =>
                              navigate(
                                "/system-user/donors",
                                {
                                  state: {
                                    initialTab:
                                      donor.donorStatus === "verified"
                                        ? "approved"
                                        : donor.donorStatus,
                                    initialSearch:
                                      donor.name,
                                  },
                                }
                              )
                            }
                            onMarkPresent={handleMarkPresent} 
                            onMarkAbsent={handleRequestMarkAbsent} 
                            onVerifyDonation={handleVerifyDonation}
                            onDeferDonation={handleRequestDeferDonation}
                            onEditVerification={handleRequestEditVerification}
                            onEditAttendance={handleRequestEditAttendance}
                          />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="py-12 text-center text-sm text-slate-400 font-medium">
                        No donors match the selected criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </motion.div>
          </AnimatePresence>

          {/* PAGINATION FOOTER */}
          {filteredRoster.length > 0 && (
            <div className="flex items-center justify-between px-1 pt-1">
              <p className="text-sm text-slate-400 font-medium">
                Showing {(currentPage - 1) * ROWS_PER_PAGE + 1}–
                {Math.min(currentPage * ROWS_PER_PAGE, filteredRoster.length)} of {filteredRoster.length} donors
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white cursor-pointer"
                >
                  <FiChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-slate-700 whitespace-nowrap">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white cursor-pointer"
                >
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>            

        {/* --- SIDEBAR --- */}
        <div className="w-full lg:w-[280px] shrink-0 flex flex-col gap-3.5">
          {/* BUTTON ROW — sits above the sidebar cards */}
          {activeTab === "attendance" ? (
            <button
              onClick={() => setIsWalkInModalOpen(true)}
              style={{ background: RED_GRADIENT, borderRadius: "100px" }}
              className="w-full px-5 py-2.5 h-11 hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              <FiPlus className="text-base" /> Add Walk-in Donor
            </button>
          ) : (
            <button
              onClick={() => setIsExportModalOpen(true)}
              style={{ background: RED_GRADIENT, borderRadius: "100px" }}
              className="w-full px-5 py-2.5 h-11 hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              <FiDownload className="text-base" /> Export Drive Report
            </button>
          )}

          <ParticipantDetailsCard donor={selectedDonor} onClear={() => setSelectedDonorId(null)} />

          {DRIVE_DATA && <DriveInfoCard drive={DRIVE_DATA} />}
        </div>
      </div>

      {/* --- ADD WALK-IN PARTICIPANT MODAL --- */}
      {isWalkInModalOpen && (
        <AddWalkInParticipantModal
          isOpen={isWalkInModalOpen}
          onClose={() => setIsWalkInModalOpen(false)}
          onRegisterNewDonor={(donor) => {
            // Just a notification hook — AddWalkInDonor.jsx already handles
            // showing the newly-registered donor in its own "Selected Participant"
            // card and closing its internal AddDonor sub-modal. This must NOT
            // close the outer walk-in modal, or the donor selection is lost.
            console.log("New donor registered via walk-in flow:", donor);
          }}
          onAddToQueue={async (donor) => {
            try {
              const response = await api.post(
                `/donation-drives/${driveId}/participants`,
                {
                  donorUid: donor.uid,
                }
              );

              if (response.data?.success) {
                setIsWalkInModalOpen(false);

                pushToast(
                  "success",
                  "Walk-in Participant Registered",
                  `${donor.name} has been successfully added to the attendance list.`
                );

                // Refresh participant list
                const [participantsRes, donorsRes] = await Promise.all([
                  api.get(`/donation-drives/${driveId}/participants`),
                  api.get(`/donor-applications?status=verified`),
                ]);

                if (participantsRes.data?.success) {
                  const donorMap = {};

                  (donorsRes.data?.data || []).forEach((application) => {
                    donorMap[application.uid] = application;
                  });

                  const mappedParticipants = (
                    participantsRes.data.data || []
                  ).map((participant) => {
                    const donorApp =
                      donorMap[participant.donorUid] || {};

                    const profile = donorApp.profile || {};
                    const donorInfo = donorApp.donor || {};

                    return {
                      id: participant.participantId,
                      participantId: participant.participantId,
                      driveId: participant.driveId,
                      donorUid: participant.donorUid,
                      donorId: participant.donorId,

                      name:
                        profile.fullName ||
                        participant.donorId,

                      avatar:
                        profile.profileImage ||
                        profile.photoUrl ||
                        "",

                      initial:
                        getInitials(
                          profile.fullName ||
                          participant.donorId
                        ),

                      contact:
                        profile.mobileNumber ||
                        profile.phone ||
                        "",

                      barangay:
                        profile.barangay ||
                        "",

                      municipality:
                        profile.municipality ||
                        "",

                      donorType:
                        donorInfo.donorType ||
                        "",

                      totalDonations:
                        donorApp.totalDonations ||
                        0,

                      bloodType:
                        donorInfo.bloodType ||
                        "",

                      sex:
                        profile.gender ||
                        "",

                      status:
                        participant.attendanceStatus ||
                        "joined",

                      donationStatus:
                        participant.donationStatus ||
                        "pending",

                      verificationOutcome:
                        participant.verificationOutcome ||
                        null,

                      remarks:
                        participant.remarks ||
                        "",

                      joinedAt:
                        participant.joinedAt ||
                        null,
                    };
                  });

                  setRoster(mappedParticipants);
                }
              }
            } catch (error) {
              console.error(
                "Failed to add walk-in participant:",
                error
              );

              pushToast(
                "error",
                "Failed to Add Participant",
                error.response?.data?.message ||
                  "Unable to add walk-in participant."
              );
            }
          }}
        />
      )}

      {/* --- MARK ABSENCE CONFIRMATION MODAL --- */}
      <MarkAbsenceModal
        isOpen={!!absenceTarget}
        participantName={absenceTarget?.name}
        onCancel={() => setAbsenceTarget(null)}
        onConfirm={handleConfirmMarkAbsent}
      />

      {/* --- UPDATE ATTENDANCE MODAL --- */}
      <UpdateAttendanceModal
        isOpen={!!editAttendanceTarget}
        participant={editAttendanceTarget}
        onClose={() => setEditAttendanceTarget(null)}
        onSave={handleSaveEditAttendance}
      />

      {/* --- UPDATE VERIFICATION MODAL --- */}
      <UpdateVerificationModal
        isOpen={!!editVerificationTarget}
        participant={editVerificationTarget}
        onClose={() => setEditVerificationTarget(null)}
        onSave={handleSaveEditVerification}
      />

      {/* --- DEFER DONATION CONFIRMATION MODAL --- */}
      <DeferDonationModal
        isOpen={!!deferTarget}
        onClose={() => setDeferTarget(null)}
        onConfirm={handleConfirmDeferDonation}
      />

      {/* --- BLOOD NOT COLLECTED CONFIRMATION MODAL --- */}
      <BloodNotCollectedModal
        isOpen={!!notCollectedTarget}
        onClose={() => setNotCollectedTarget(null)}
        onConfirm={handleConfirmNotCollected}
      />

      {/* --- EXPORT DRIVE REPORT MODAL --- */}
      <ExportDriveReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        driveTitle={DRIVE_DATA?.title || ""}
        onExport={({ format, scope }) => {
          setIsExportModalOpen(false);

          const source = scope === "filtered" ? filteredRoster : roster;

          const headers = [
            "Donor ID", "Full Name", "Blood Type", "Sex", "Contact",
            "Municipality", "Barangay", "Donor Type", "Donation Status",
            "Verification Outcome", "Remarks", "Registration Date",
          ];

          const rows = source.map((d) => [
            d.donorId || "—",
            d.name || "—",
            d.bloodType || "—",
            titleCase(d.sex),
            d.contact || "—",
            d.municipality || "—",
            d.barangay || "—",
            d.donorType ? titleCase(d.donorType) : "—",
            d.donationStatus ? titleCase(d.donationStatus) : "—",
            d.verificationOutcome ? titleCase(d.verificationOutcome) : "—",
            d.remarks || "—",
            exportFormatDate(d.joinedAt),
          ]);

          const ext = format === "pdf" ? "pdf" : "xlsx";
          downloadExport({
            format,
            fileName: `${DRIVE_DATA?.title || "Donation Drive"} Report.${ext}`,
            sheetName: "Drive Participants",
            title: `${DRIVE_DATA?.title || "Donation Drive"} — Drive Report`,
            subtitle: `${scope === "filtered" ? "Filtered participants" : "All participants"} · ${
              rows.length
            } donor${rows.length === 1 ? "" : "s"}`,
            orientation: "landscape",
            headers,
            rows,
          });

          pushToast(
            "success",
            "Report Exported",
            `The drive report has been downloaded as a ${
              format === "pdf" ? "PDF" : "Excel"
            } file.`
          );
        }}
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
    </motion.div>
  );
}