import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../../services/api";
import {
  FiX,
  FiUser,
  FiUserX,
  FiUserCheck,
  FiCalendar,
  FiPhone,
  FiClock,
  FiFileText,
  FiCheckCircle,
  FiEdit3,
  FiSearch,
  FiChevronDown,
  FiCheck,
} from "react-icons/fi";

// --- LOCAL CUSTOM ICON IMPORTS FROM ICONS FOLDER ---
import Member from "../../../assets/images/Icons/MemberSince-Icon.png";
import TotDonations from "../../../assets/images/Icons/TotalDonations-Icon.png";
import DrivesJoined from "../../../assets/images/Icons/DrivesJoined-Icon.png";
import ReqResponded from "../../../assets/images/Icons/RequestsResponded-Icon.png";
import Verified from "../../../assets/images/Icons/Verified-Icon.png";
import BloodIcon from "../../../assets/images/Icons/Blood-Icon.png";
import GenderIcon from "../../../assets/images/Icons/Gender-Icon.png";
import BrgyIcon from "../../../assets/images/Icons/Brngy-Icon.png";
import MunicipalityIcon from "../../../assets/images/Icons/Municipality-Icon.png";
import RegionIcon from "../../../assets/images/Icons/Region-Icon.png";
import LocationIcon from "../../../assets/images/Icons/Location-Icon.png";
import EditIcon from "../../../assets/images/Icons/Edit-Icon.png";
import MobileRegistrationIcon from "../../../assets/images/Icons/MobileRegistration-Icon.png";

// --- SMALL SORT ICON (double chevron, kept inline to avoid an extra icon dependency) ---
const SortIcon = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M8 9l4-4 4 4M8 15l4 4 4-4" />
  </svg>
);

// --- IMG-BASED ICON WRAPPER (so a PNG can drop into the same `icon` slot as a react-icon component) ---
const MobileRegistrationIconComp = ({ className }) => (
  <img src={MobileRegistrationIcon} alt="Mobile Registration" className={`${className} object-contain`} />
);

// --- STATUS -> ICON/COLOR LOOKUP FOR ACCOUNT & REGISTRATION CARDS ---
const STATUS_CONFIG = {
  Verified: { icon: FiCheckCircle, bgClass: "bg-emerald-50 text-[#22C55E] border-emerald-100" },
  Pending: { icon: FiClock, bgClass: "bg-amber-50 text-[#F59E0B] border-amber-100" },
  Registered: { icon: FiUser, bgClass: "bg-emerald-50 text-[#22C55E] border-emerald-100" },
  "No Account": { icon: FiUserX, bgClass: "bg-slate-100 text-slate-500 border-slate-200" },
  "Mobile Registration": { icon: MobileRegistrationIconComp, bgClass: "bg-emerald-50 text-[#22C55E] border-emerald-100" },
  "Manual Entry": { icon: FiEdit3, bgClass: "bg-red-50 text-[#C8102E] border-red-100" },
  "Linked": { icon: FiUserCheck, bgClass: "bg-blue-50 text-[#1D6FE0] border-blue-100" },
  "Imported": { icon: FiUserCheck, bgClass: "bg-violet-50 text-violet-600 border-violet-100" },
};

const formatDate = (value) => {
  if (!value) return "—";

  let date;

  if (
    typeof value === "object" &&
    value !== null &&
    typeof value.toDate === "function"
  ) {
    date = value.toDate();
  } else if (
    typeof value === "object" &&
    value !== null &&
    value._seconds !== undefined
  ) {
    date = new Date(value._seconds * 1000);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const formatStatus = (value) => {
  if (!value) return "—";

  return value
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
};

// --- DONATION HISTORY STATUS PILL COLORS ---
const HISTORY_STATUS_STYLES = {
  Completed: "bg-slate-100 text-slate-500 border-slate-200",
  Fulfilled: "bg-emerald-50 text-[#22C55E] border-emerald-100",
  Pending: "bg-amber-50 text-[#F59E0B] border-amber-100",
  Cancelled: "bg-red-50 text-[#C8102E] border-red-100",
};

// --- REUSABLE DATA ENTRY CELL GRID ITEM ---
const DataField = ({ label, icon: Icon, iconSrc, value, isBadge, badgeClass }) => (
  <div className="space-y-1.5">
    <div className="flex items-center gap-1.5 select-none">
      {Icon && <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
      {iconSrc && (
        <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain shrink-0 opacity-70" />
      )}
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        {label}
      </span>
    </div>
    {isBadge ? (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${badgeClass}`}
      >
        {value}
      </span>
    ) : (
      <span className="text-sm font-semibold text-slate-800 tracking-tight break-words block">
        {value || "—"}
      </span>
    )}
  </div>
);

// --- REUSABLE SECTION WRAPPER ---
// Whole years from an ISO birthdate ("YYYY-MM-DD") to today, or null.
const ageFromBirthdate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age >= 0 ? age : null;
};

const UnverifiedBadge = () => (
  <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold border bg-amber-50 text-amber-600 border-amber-100 align-middle">
    Unverified
  </span>
);

const InfoSection = ({ title, children }) => (
  <div className="space-y-4 bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs">
    <div className="flex items-center gap-2 border-b border-slate-100/80 pb-3 select-none">
      <div className="w-[3px] h-3.5 bg-[#C8102E] rounded-full" />
      <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">
        {title}
      </h4>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
      {children}
    </div>
  </div>
);

// --- REUSABLE SYSTEM PROFILE METADATA CARDS ---
const SystemCard = ({ label, value }) => {
  const config = STATUS_CONFIG[value] || {
    icon: null,
    bgClass: "bg-slate-100 text-slate-600 border-slate-200",
  };
  const Icon = config.icon;
  return (
    <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block select-none">
        {label}
      </span>
      <div className="flex items-center">
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${config.bgClass}`}
        >
          {Icon && <Icon className="w-3 h-3" />}
          {value}
        </span>
      </div>
    </div>
  );
};

// --- HEADER STAT ITEM ---
const HeaderStat = ({ icon, value, label, showDivider }) => (
  <div className="flex items-center gap-3 relative pr-6">
    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-slate-100 shadow-2xs p-2 shrink-0">
      <img src={icon} alt={label} className="w-full h-full object-contain" />
    </div>
    <div>
      <span className="block text-lg font-black text-slate-900 tracking-tight leading-none">
        {value}
      </span>
      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1 whitespace-nowrap">
        {label}
      </span>
    </div>
    {showDivider && (
      <div className="h-9 w-[1px] bg-slate-900/[0.06] absolute right-0 top-1/2 -translate-y-1/2 hidden sm:block" />
    )}
  </div>
);

const MONTH_LABELS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

const normalizeDonationHistoryRecord = (record, index) => {
  if (!record) return null;

  const dateValue = record.donationDate || record.date || record.activityDate || record.createdAt;
  const parsedDate = new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  const donationType = (record.donationType || record.type || "drive").toLowerCase();
  const category = record.category || record.eventType || (donationType === "request" ? "Blood Request" : donationType === "imported" ? "Past Donation" : "Donation Drive");
  const title =
    record.title ||
    record.eventTitle ||
    record.driveName ||
    record.requestTitle ||
    (donationType === "request" ? "Blood Request Donation" : "Drive Donation");
  const subtitle =
    record.subtitle ||
    record.location ||
    record.eventLocation ||
    record.venue ||
    "No details provided";
  const status = record.status || record.bloodStatus || record.eventStatus || "Completed";

  return {
    id: record.id || record._id || record.referenceId || `history-${index}`,
    date: dateValue,
    category,
    title,
    subtitle,
    status,
  };
};

// --- DONATION HISTORY TAB CONTENT ---
const DonationHistory = ({ records }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [expandedYears, setExpandedYears] = useState({});
  const [yearFilter, setYearFilter] = useState("all");
  const [yearFilterOpen, setYearFilterOpen] = useState(false);

  const normalizedRecords = (records || [])
    .map(normalizeDonationHistoryRecord)
    .filter(Boolean);

  const availableYears = Array.from(
    new Set(normalizedRecords.map((r) => new Date(r.date).getFullYear()))
  ).sort((a, b) => b - a);

  const filtered = normalizedRecords.filter((r) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (r.title || "").toLowerCase().includes(q) ||
      (r.category || "").toLowerCase().includes(q) ||
      (r.subtitle || "").toLowerCase().includes(q) ||
      (r.status || "").toLowerCase().includes(q);
    const matchesYear =
      yearFilter === "all" || new Date(r.date).getFullYear() === yearFilter;
    return matchesSearch && matchesYear;
  });

  const sorted = [...filtered].sort((a, b) =>
    sortOrder === "newest"
      ? new Date(b.date) - new Date(a.date)
      : new Date(a.date) - new Date(b.date)
  );

  const groupedByYear = sorted.reduce((acc, record) => {
    const year = new Date(record.date).getFullYear();
    if (!acc[year]) acc[year] = [];
    acc[year].push(record);
    return acc;
  }, {});

  const years = Object.keys(groupedByYear).sort((a, b) =>
    sortOrder === "newest" ? b - a : a - b
  );

  const sortOptions = [
    { key: "newest", label: "Newest First" },
    { key: "oldest", label: "Oldest First" },
  ];

  if (normalizedRecords.length === 0) {
    return (
      <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-sm font-medium text-slate-400 shadow-3xs">
        <FiFileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
        No successful drive or request donation records are logged for this donor yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Search + Sort controls */}
      <div className="flex items-center justify-end gap-2.5 flex-wrap">
        <div className="relative">
          <FiSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search donation history..."
            className="pl-8 pr-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl w-56 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15 focus:border-[#C8102E]/30 placeholder:text-slate-400"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setYearFilterOpen((v) => !v);
              setSortOpen(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer border ${
              yearFilter !== "all"
                ? "text-[#C8102E] border-[#C8102E] bg-red-50/40"
                : "text-slate-600 bg-white border-slate-200 hover:bg-slate-50"
            }`}
          >
            <FiCalendar className={`w-3.5 h-3.5 ${yearFilter !== "all" ? "text-[#C8102E]" : "text-slate-400"}`} />
            {yearFilter === "all" ? "All Years" : yearFilter}
            <FiChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${yearFilterOpen ? "rotate-180" : ""}`} />
          </button>

          <AnimatePresence>
            {yearFilterOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setYearFilterOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-100 rounded-xl shadow-lg p-1.5 z-40"
                >
                  <span className="block px-2.5 py-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">
                    Select Year
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setYearFilter("all");
                      setYearFilterOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-left cursor-pointer transition-colors ${
                      yearFilter === "all" ? "text-[#C8102E] bg-red-50/60" : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    All Years
                    {yearFilter === "all" && <FiCheck className="w-3.5 h-3.5" />}
                  </button>
                  {availableYears.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => {
                        setYearFilter(year);
                        setYearFilterOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-left cursor-pointer transition-colors ${
                        yearFilter === year ? "text-[#C8102E] bg-red-50/60" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {year}
                      {yearFilter === year && <FiCheck className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setSortOpen((v) => !v);
              setYearFilterOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <SortIcon className="w-3.5 h-3.5 text-slate-400" />
            Sort by
            <FiChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${sortOpen ? "rotate-180" : ""}`} />
          </button>

          <AnimatePresence>
            {sortOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setSortOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-100 rounded-xl shadow-lg p-1.5 z-40"
                >
                  <span className="block px-2.5 py-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">
                    Sort by
                  </span>
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setSortOrder(opt.key);
                        setSortOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-left cursor-pointer transition-colors ${
                        sortOrder === opt.key
                          ? "text-[#C8102E] bg-red-50/60"
                          : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                      {sortOrder === opt.key && <FiCheck className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Timeline grouped by year */}
      {sorted.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-sm font-medium text-slate-400 shadow-3xs">
          <FiFileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
          No results match your search.
        </div>
      ) : (
        years.map((year) => {
          const yearRecords = groupedByYear[year];
          const isExpanded = !!expandedYears[year];
          const visibleRecords = isExpanded ? yearRecords : yearRecords.slice(0, 2);
          const remaining = yearRecords.length - visibleRecords.length;

          return (
            <div key={year}>
              <h5 className="text-xs font-black text-slate-400 tracking-widest mb-3 select-none">
                {year}
              </h5>

              <div>
                {visibleRecords.map((record, idx) => {
                  const d = new Date(record.date);
                  const isLast = idx === visibleRecords.length - 1 && remaining === 0;
                  return (
                    <div key={record.id} className="flex gap-4">
                      <div className="w-9 text-right shrink-0 pt-0.5">
                        <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {MONTH_LABELS[d.getMonth()]}
                        </span>
                        <span className="block text-sm font-black text-slate-700 leading-tight">
                          {d.getDate()}
                        </span>
                      </div>

                      <div className="relative flex flex-col items-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-[#C8102E] mt-1.5 shrink-0" />
                        {!isLast && <div className="w-px flex-1 bg-slate-200 mt-1" />}
                      </div>

                      <div className={`flex-1 ${isLast ? "pb-1" : "pb-6"}`}>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {record.category}
                        </span>
                        <h5 className="text-sm font-black text-slate-800 mt-0.5">
                          {record.title}
                        </h5>
                        <p className="text-xs text-slate-400 mt-0.5">{record.subtitle}</p>
                        <span
                          className={`inline-flex mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            HISTORY_STATUS_STYLES[record.status] || "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          {record.status}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {remaining > 0 && (
                  <div className="flex gap-4">
                    <div className="w-9 shrink-0" />
                    <div className="w-2 shrink-0" />
                    <button
                      type="button"
                      onClick={() => setExpandedYears((prev) => ({ ...prev, [year]: true }))}
                      className="flex items-center gap-1 text-xs font-bold text-[#C8102E] hover:text-[#b00e28] pb-6 cursor-pointer"
                    >
                      <FiChevronDown className="w-3.5 h-3.5" />
                      View all {year} activities ({remaining} more)
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default function ViewDonorModal({ isOpen, onClose, donorData, onEditClick }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [donationHistory, setDonationHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !donorData) {
      setDonationHistory([]);
      return;
    }

    const donorUid = donorData?.uid || donorData?.userId || donorData?._id;

    if (!donorUid) {
      setDonationHistory([]);
      return;
    }

    let isMounted = true;

    const fetchDonationHistory = async () => {
      try {
        setHistoryLoading(true);

        const response = await api.get(`/donors/${donorUid}/donation-history`);

        if (isMounted && response.data?.success) {
          setDonationHistory(response.data?.data || []);
        } else if (isMounted) {
          setDonationHistory([]);
        }
      } catch (error) {
        console.error("Failed to fetch donor donation history:", error);
        if (isMounted) {
          setDonationHistory([]);
        }
      } finally {
        if (isMounted) {
          setHistoryLoading(false);
        }
      }
    };

    fetchDonationHistory();

    return () => {
      isMounted = false;
    };
  }, [isOpen, donorData?.uid, donorData?.userId, donorData?._id]);

  if (!isOpen || !donorData) return null;

  const {
    name: fullName = "Unnamed Donor",
    photo: photoUrl = "",
    id: donorId = "—",

    bloodType = "—",
    type: donorType = "—",
    eligibility = "—",


    dob = "—",
    dateOfBirth = null,
    dateOfBirthVerified = true,
    gender = "—",
    mobile = "—",

    region = "—",
    province = "—",
    municipality = "—",
    barangay = "—",

    lastDonation = "No Previous Donation",
    nextEligible = "—",

    donorStatus = "—",
    accountStatus = "—",
    registrationType = null,

    createdAt = null,
    verifiedAt = null,

  } = donorData;

  const totalDonations = donorData.total ?? 0;
  const bloodTypeLabel =
    bloodType === "not_available" ? "Not Available" : bloodType;
  const resolvedDonationHistory = donationHistory;
  const drivesJoined = donorData.drivesJoined ?? 0;
  const requestsResponded = donorData.requestsResponded ?? 0;
  const totalDonationsRecorded = donorData.totalDonationsRecorded ?? totalDonations;

  const memberSince = formatDate(createdAt);
  const formattedVerifiedAt = formatDate(verifiedAt);

  const registrationSource =
  registrationType === "app"
    ? "Mobile Registration"
    : registrationType === "manual"
      ? "Manual Entry"
      : registrationType === "imported" ? "Imported" : registrationType === "linked"
        ? "Linked"
        : "—";
  const donorEligibilityStatus = eligibility;
  const initialLetter = fullName.charAt(0);

  const ageYears = ageFromBirthdate(dateOfBirth);
  const ageText = ageYears === null ? "—" : `${dateOfBirthVerified === false ? "~" : ""}${ageYears}`;

  const formattedGender =
  gender === "male"
    ? "Male"
    : gender === "female"
      ? "Female"
      : gender === "prefer_not_to_say"
        ? "Prefer Not to Say"
        : gender;

  const eligibilityBadgeClass = (val) =>
    val === "Eligible"
      ? "bg-emerald-50 text-[#22C55E] border-emerald-100"
      : "bg-amber-50 text-[#F59E0B] border-amber-100";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-x-hidden">
      {/* Backdrop Blur Overlays */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
      />

      {/* Main Dialog View Window */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-white w-full max-w-[840px] h-[92vh] md:h-[650px] rounded-[24px] shadow-2xl flex flex-col overflow-hidden font-['Google_Sans',_sans-serif]"
      >
        {/* --- HEADER UPPER CONTAINER --- */}
        <div className="relative shrink-0 select-none overflow-hidden bg-gradient-to-br from-[#FBE7EA] via-[#FDF3F1] to-white">
          {/* Decorative soft circles */}
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#F3AEBB]/20" />
          <div className="pointer-events-none absolute top-6 right-24 w-28 h-28 rounded-full bg-[#F3AEBB]/25" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/80 hover:bg-white text-slate-400 hover:text-slate-600 transition-all cursor-pointer z-30"
          >
            <FiX className="w-4 h-4" />
          </button>

          {/* Profile row */}
          <div className="relative z-20 px-6 pt-7 flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="w-[76px] h-[76px] rounded-full overflow-hidden border-[3px] border-white shadow-md bg-slate-200 flex items-center justify-center">
                {photoUrl ? (
                  <img src={photoUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black text-white bg-[#C8102E] w-full h-full flex items-center justify-center">
                    {initialLetter}
                  </span>
                )}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-xs p-0.5">
                <img src={Verified} alt="Verified" className="w-full h-full object-contain" />
              </div>
            </div>

            <div className="pt-1.5 space-y-2">
              <div>
                <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-none">
                  {fullName}
                </h2>
                <p className="text-[11px] font-mono font-bold text-slate-400 tracking-wider mt-1.5">
                  {donorId}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-black rounded-full bg-white text-[#C8102E] border border-[#C8102E]/15 shadow-2xs">
                  <img src={BloodIcon} alt="" className="w-3 h-3 object-contain" />
                  {bloodTypeLabel}
                </span>
                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-[#22C55E] border border-emerald-100">
                  {donorType}
                </span>
                <span
                  className={`px-2.5 py-1 text-xs font-bold rounded-full border ${eligibilityBadgeClass(
                    eligibility
                  )}`}
                >
                  {eligibility}
                </span>
              </div>
            </div>
          </div>

          {/* --- STATS ROW --- */}
          <div className="relative z-20 px-6 mt-6 pb-5">
            <div className="flex items-center justify-between flex-wrap gap-y-4">
              <HeaderStat icon={TotDonations} value={totalDonations} label="Total Donations" showDivider />
              <HeaderStat icon={DrivesJoined} value={drivesJoined} label="Drives Joined" showDivider />
              <HeaderStat icon={ReqResponded} value={requestsResponded} label="Requests Responded" showDivider />
              <HeaderStat icon={Member} value={memberSince} label="Member Since" />
            </div>
          </div>

          {/* --- NAVIGATION TABS SELECTOR STRIP --- */}
          <div className="relative z-20 bg-white px-6 flex items-center gap-6 border-t border-slate-100">
            <button
              onClick={() => setActiveTab("overview")}
              className={`text-xs font-bold py-3 relative transition-colors cursor-pointer ${
                activeTab === "overview" ? "text-[#C8102E]" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Overview
              {activeTab === "overview" && (
                <motion.div
                  layoutId="stripMarker"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C8102E] rounded-full"
                />
              )}
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`text-xs font-bold py-3 relative transition-colors cursor-pointer ${
                activeTab === "history" ? "text-[#C8102E]" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Donation History
              {activeTab === "history" && (
                <motion.div
                  layoutId="stripMarker"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C8102E] rounded-full"
                />
              )}
            </button>
          </div>
        </div>

        {/* --- MAIN BODY SCROLL AREA CONTAINER --- */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50/40 space-y-4">
          <AnimatePresence mode="wait">
            {activeTab === "overview" ? (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="space-y-4"
              >
                {/* --- INFO SUBBLOCK 1: PERSONAL DETAILS MATRIX --- */}
                <InfoSection title="Personal Information">
                  <DataField label="Full Name" icon={FiUser} value={fullName} />
                  <DataField
                    label="Date of Birth"
                    icon={FiCalendar}
                    value={dateOfBirthVerified === false ? <>{dob}<UnverifiedBadge /></> : dob}
                  />
                  <DataField label="Age" icon={FiUser} value={ageText} />
                  <DataField label="Gender" iconSrc={GenderIcon} value={formattedGender} />
                  <DataField label="Mobile Number" icon={FiPhone} value={mobile} />
                  <DataField label="Region" iconSrc={RegionIcon} value={region} />
                  <DataField label="Province" iconSrc={LocationIcon} value={province} />
                  <DataField label="Municipality" iconSrc={MunicipalityIcon} value={municipality} />
                  <DataField label="Barangay" iconSrc={BrgyIcon} value={barangay} />
                </InfoSection>

                {/* --- INFO SUBBLOCK 2: CLINICAL DONOR PROFILES --- */}
                <InfoSection title="Donor Details">
                  <DataField
                    label="Blood Type"
                    value={bloodTypeLabel}
                    isBadge
                    badgeClass="bg-red-50 text-[#C8102E] border-red-100"
                  />
                  <DataField
                    label="Donor Type"
                    value={donorType}
                    isBadge
                    badgeClass="bg-emerald-50 text-[#22C55E] border-emerald-100"
                  />
                  <DataField
                    label="Eligibility Status"
                    value={donorEligibilityStatus}
                    isBadge
                    badgeClass={eligibilityBadgeClass(donorEligibilityStatus)}
                  />
                  <DataField label="Last Donation" icon={FiClock} value={lastDonation} />
                  <DataField label="Next Eligible" icon={FiCalendar} value={nextEligible} />
                  <DataField label="Total Donations" value={totalDonationsRecorded} />
                </InfoSection>

                {/* --- INFO SUBBLOCK 3: ACCOUNT & REGISTRATION --- */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 select-none px-1">
                    <div className="w-[3px] h-3.5 bg-[#C8102E] rounded-full" />
                    <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">
                      Account &amp; Registration
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <SystemCard label="Donor Status" value={formatStatus(donorStatus)} />
                    <SystemCard label="Account Status" value={formatStatus(accountStatus)} />
                    <SystemCard label="Registration Source" value={registrationSource} />
                    <SystemCard label="Date Added" value={formattedVerifiedAt} />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
              >
                {historyLoading ? (
                  <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-sm font-medium text-slate-400 shadow-3xs">
                    <FiFileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    Loading donation history...
                  </div>
                ) : (
                  <DonationHistory records={resolvedDonationHistory} />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* --- ACTION FOOTER PANEL --- */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100 shrink-0 select-none">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-3xs"
          >
            Close
          </button>

          <button
            type="button"
            onClick={() => onEditClick?.(donorData)}
            style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
            className="px-5 py-2 hover:opacity-95 text-white text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-2"
          >
            <img src={EditIcon} alt="Edit" className="w-3.5 h-3.5 object-contain" />
            <span>Edit Donor</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}