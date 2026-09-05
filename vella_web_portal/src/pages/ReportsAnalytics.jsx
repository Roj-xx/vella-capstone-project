import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiDownload,
  FiPrinter,
  FiCalendar,
  FiChevronDown,
  FiChevronUp,
  FiCheck,
  FiMapPin,
  FiUsers,
  FiDroplet,
  FiArrowRight,
  FiTarget,
  FiTrendingUp,
  FiAlertTriangle,
  FiInfo,
} from "react-icons/fi";

import BloodBagIcon from "../assets/images/Illustrations/BloodBag.svg";
import DrivePhoto1 from "../assets/images/SamplePicture1.png";
import DrivePhoto2 from "../assets/images/SamplePicture2.png";

// --- SHARED BRAND STYLES (matches Dashboard.jsx / DonationDrives.jsx conventions) ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// --- BANNER GRADIENT (same treatment as DonationDrives.jsx's DriveCard photo overlay) ---
const BANNER_GRADIENT =
  "linear-gradient(to bottom, transparent 0%, rgba(255, 27, 27, 0.02) 62%, rgba(156, 0, 16, 0.7) 94%)";

// --- BLOOD STOCK STATUS COLORS (identical palette to the Dashboard's Blood Stock Overview) ---
const STOCK_STATUS = {
  normal: { dot: "bg-amber-500", label: "text-amber-600", bg: "bg-amber-50" },
  low: { dot: "bg-rose-500", label: "text-rose-600", bg: "bg-rose-50" },
  high: { dot: "bg-emerald-500", label: "text-emerald-600", bg: "bg-emerald-50" },
};

// --- REPORT PERIOD OPTIONS ---
const PERIOD_TABS = [
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
  { key: "custom", label: "Custom Range" },
];

const AVAILABLE_MONTHS = ["August 2026", "July 2026", "June 2026", "May 2026", "April 2026"];

// --- BLOOD COLLECTION SUMMARY DATA (verified units collected this period, by blood type) ---
const BLOOD_SUMMARY = [
  { type: "O+", level: 55, status: "normal", units: 11 },
  { type: "O-", level: 22, status: "low", units: 4 },
  { type: "A+", level: 90, status: "high", units: 10 },
  { type: "A-", level: 24, status: "low", units: 5 },
  { type: "B+", level: 58, status: "normal", units: 9 },
  { type: "B-", level: 20, status: "low", units: 3 },
  { type: "AB+", level: 14, status: "low", units: 2 },
  { type: "AB-", level: 21, status: "low", units: 2 },
];

const COLLECTION_STATS = {
  totalCollected: 46,
  monthlyTarget: 120,
  mostCollected: { type: "A+", units: 10 },
  lowestCollection: { type: "AB+", units: 2 },
};

// --- ACTIVITY STATUS PILL COLORS ---
const ACTIVITY_STATUS = {
  completed: { bg: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-500", label: "Completed" },
  fulfilled: { bg: "bg-indigo-50", text: "text-indigo-600", dot: "bg-indigo-500", label: "Fulfilled" },
};

// --- ACTIVITIES RECORDED THIS PERIOD ---
const DONATION_DRIVES = [
  {
    id: "d1",
    image: DrivePhoto1,
    title: "University Blood Drive",
    location: "MarSU Covered Court",
    date: "Aug 08, 2026",
    time: "8:00 AM - 4:00 PM",
    attended: 68,
    units: 23,
    status: "completed",
  },
  {
    id: "d2",
    image: DrivePhoto2,
    title: "Community Blood Drive",
    location: "Boac Municipal Plaza",
    date: "Aug 21, 2026",
    time: "8:00 AM - 3:00 PM",
    attended: 45,
    units: 23,
    status: "completed",
  },
];

const BLOOD_REQUESTS = [
  {
    id: "r1",
    bloodType: "O+",
    title: "O+ Request — Boac District Hospital",
    location: "Boac District Hospital",
    date: "Aug 05, 2026",
    time: "10:00 AM",
    donors: 12,
    units: 23,
    status: "fulfilled",
    highlighted: false,
  },
  {
    id: "r2",
    bloodType: "A+",
    title: "A+ Request — Gasan Rural Health Unit",
    location: "Gasan Rural Health Unit",
    date: "Aug 12, 2026",
    time: "2:00 PM",
    donors: 8,
    units: 23,
    status: "fulfilled",
    highlighted: true,
  },
];

// --- SINGLE BLOOD BAG VISUAL (illustration + live fill level + hover tooltip) ---
// Body bounds copied from BloodBag.svg's own body path (matches Dashboard.jsx's implementation).
const BloodBagVisual = ({ type, level, status, units }) => {
  const cfg = STOCK_STATUS[status];
  const bodyX = 46, bodyY = 50, bodyW = 68, bodyH = 90;
  const fillH = bodyH * (level / 100);
  const fillY = bodyY + bodyH - fillH;

  return (
    <div className="group relative flex flex-col items-center gap-1">
      {/* Hover tooltip */}
      <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none z-20 whitespace-nowrap">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-100 px-3 py-2">
          <p className="text-sm font-black text-slate-800 leading-tight">{units} units collected</p>
          <p className="text-[10px] text-slate-400 font-medium">Blood type {type} · {level}% of goal</p>
        </div>
        <div className="w-3 h-3 bg-white border-r border-b border-slate-100 rotate-45 mx-auto -mt-1.5" />
      </div>

      <div className="relative w-full max-w-[88px] aspect-[160/214] shrink-0 transition-all duration-300 ease-out will-change-transform group-hover:scale-[1.06]">
        {/* Base artwork — Illustrations/BloodBag.svg */}
        <img src={BloodBagIcon} alt="" className="absolute inset-0 w-full h-full object-contain" />

        {/* Dynamic liquid fill, clipped to the bag's real body shape so it lines up exactly */}
        <svg viewBox="0 0 160 214" className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <linearGradient id={`report-blood-gradient-${type}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#C4243D" />
              <stop offset="55%" stopColor="#B0001A" />
              <stop offset="100%" stopColor="#960015" />
            </linearGradient>
            <clipPath id={`report-bag-clip-${type}`}>
              <path d="M98 50H62C53.1634 50 46 57.1634 46 66V124C46 132.837 53.1634 140 62 140H98C106.837 140 114 132.837 114 124V66C114 57.1634 106.837 50 98 50Z" />
            </clipPath>
          </defs>
          <rect
            x={bodyX}
            y={fillY}
            width={bodyW}
            height={fillH}
            fill={`url(#report-blood-gradient-${type})`}
            clipPath={`url(#report-bag-clip-${type})`}
          />
          <text
            x={bodyX + bodyW / 2}
            y={bodyY + bodyH / 2 + 4}
            textAnchor="middle"
            fontSize="17"
            fontWeight="800"
            fill={level > 45 ? "white" : "#334155"}
          >
            {type}
          </text>
        </svg>
      </div>

      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${cfg.bg} ${cfg.label}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        {status === "normal" ? "Normal" : status === "low" ? "Low" : "High"}
      </span>
    </div>
  );
};

// --- STAT SUMMARY CARD (Total Collected / Most Collected / Lowest Collection) ---
const SummaryStatCard = ({ icon: Icon, tint, label, children }) => {
  const tints = {
    red: "bg-red-50/70 border-red-100",
    emerald: "bg-emerald-50/70 border-emerald-100",
    rose: "bg-rose-50/70 border-rose-100",
  };
  const iconTints = {
    red: "text-[#C8102E]",
    emerald: "text-emerald-600",
    rose: "text-rose-600",
  };
  return (
    <div className={`rounded-2xl border p-4 ${tints[tint]}`}>
      <div className={`w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center ${iconTints[tint]}`}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mt-2.5">{label}</p>
      {children}
    </div>
  );
};

// --- ACTIVITY ROW STATUS PILL ---
const ActivityStatusPill = ({ status }) => {
  const cfg = ACTIVITY_STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

// --- CIRCULAR RED "VIEW" ARROW BUTTON ---
const ActivityArrowButton = ({ onClick }) => (
  <button
    onClick={onClick}
    style={{ background: RED_GRADIENT }}
    className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm shrink-0 hover:opacity-90 transition-all cursor-pointer"
  >
    <FiArrowRight className="w-4 h-4" />
  </button>
);

// --- DONATION DRIVE ROW ---
const DriveActivityRow = ({ drive, onView }) => (
  <div className="flex items-center gap-4 p-3 rounded-2xl border border-slate-100 hover:bg-slate-50/60 transition-colors">
    <div className="relative w-32 h-[92px] rounded-2xl overflow-hidden shrink-0 bg-slate-100">
      <img src={drive.image} alt={drive.title} className="w-full h-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none" style={{ background: BANNER_GRADIENT }} />
      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold text-white bg-white/15 backdrop-blur-sm border border-white/25">
        <span className={`w-1 h-1 rounded-full ${ACTIVITY_STATUS[drive.status].dot}`} />
        {ACTIVITY_STATUS[drive.status].label}
      </span>
    </div>

    <div className="flex-1 min-w-0">
      <h4 className="text-sm font-black text-slate-800 tracking-tight truncate">{drive.title}</h4>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1.5">
        <FiMapPin className="w-3 h-3 text-[#C8102E] shrink-0" />
        <span className="truncate">{drive.location}</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1">
        <FiCalendar className="w-3 h-3 text-slate-300 shrink-0" />
        {drive.date} · {drive.time}
      </div>

      <div className="border-t border-slate-100 mt-2.5 pt-2.5 flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs">
          <FiUsers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <b className="font-black text-slate-700">{drive.attended}</b>
          <span className="text-slate-400 font-semibold">Attended</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs">
          <FiDroplet className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
          <b className="font-black text-slate-700">{drive.units}</b>
          <span className="text-slate-400 font-semibold">Units</span>
        </span>
      </div>
    </div>

    <div className="hidden sm:flex flex-col items-center justify-between gap-3 self-stretch py-1 shrink-0">
      <ActivityStatusPill status={drive.status} />
      <ActivityArrowButton onClick={() => onView?.(drive)} />
    </div>
    <div className="sm:hidden shrink-0">
      <ActivityArrowButton onClick={() => onView?.(drive)} />
    </div>
  </div>
);

// --- BLOOD REQUEST ROW ---
const RequestActivityRow = ({ request, onView }) => (
  <div
    className={`flex items-center gap-4 p-3 rounded-2xl border transition-colors ${
      request.highlighted
        ? "border-[#C8102E]/40 bg-red-50/30"
        : "border-slate-100 hover:bg-slate-50/60"
    }`}
  >
    <div className="relative w-32 h-[92px] rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/60 border border-rose-100 flex flex-col items-center justify-center shrink-0">
      <span className="text-2xl font-black text-[#C8102E] leading-none">{request.bloodType}</span>
      <span className="text-[9px] font-bold text-rose-300 uppercase tracking-wide mt-1.5">Blood Type</span>
      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold text-white bg-[#C8102E] shadow-sm">
        <span className={`w-1 h-1 rounded-full ${ACTIVITY_STATUS[request.status].dot} brightness-150`} />
        {ACTIVITY_STATUS[request.status].label}
      </span>
    </div>

    <div className="flex-1 min-w-0">
      <h4 className="text-sm font-black text-slate-800 tracking-tight truncate">{request.title}</h4>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1.5">
        <FiMapPin className="w-3 h-3 text-[#C8102E] shrink-0" />
        <span className="truncate">{request.location}</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1">
        <FiCalendar className="w-3 h-3 text-slate-300 shrink-0" />
        {request.date} · {request.time}
      </div>

      <div className="border-t border-slate-100 mt-2.5 pt-2.5 flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs">
          <FiUsers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <b className="font-black text-slate-700">{request.donors}</b>
          <span className="text-slate-400 font-semibold">Donors</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs">
          <FiDroplet className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
          <b className="font-black text-slate-700">{request.units}</b>
          <span className="text-slate-400 font-semibold">Units</span>
        </span>
      </div>
    </div>

    <div className="hidden sm:flex flex-col items-center justify-between gap-3 self-stretch py-1 shrink-0">
      <ActivityStatusPill status={request.status} />
      <ActivityArrowButton onClick={() => onView?.(request)} />
    </div>
    <div className="sm:hidden shrink-0">
      <ActivityArrowButton onClick={() => onView?.(request)} />
    </div>
  </div>
);

// --- LEGEND DOT ---
const LegendItem = ({ dot, label, description }) => (
  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
    <span className="font-black text-slate-500">{label}</span> — {description}
  </span>
);

export default function ReportsAnalytics() {
  const [selectedPeriod, setSelectedPeriod] = useState("monthly");
  const [selectedMonth, setSelectedMonth] = useState(AVAILABLE_MONTHS[0]);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [showAllActivities, setShowAllActivities] = useState(false);

  const targetPercent = Math.round(
    (COLLECTION_STATS.totalCollected / COLLECTION_STATS.monthlyTarget) * 1000
  ) / 10;
  const remaining = COLLECTION_STATS.monthlyTarget - COLLECTION_STATS.totalCollected;

  const totalActivities = DONATION_DRIVES.length + BLOOD_REQUESTS.length;

  // Collapsed view shows the first few activities overall (drives first, then requests),
  // grouped back into their sections for rendering — matches the reference's "Show Less" state.
  const MAX_COLLAPSED_ITEMS = 3;
  const combinedActivities = [
    ...DONATION_DRIVES.map((d) => ({ kind: "drive", data: d })),
    ...BLOOD_REQUESTS.map((r) => ({ kind: "request", data: r })),
  ];
  const visibleCombined = showAllActivities
    ? combinedActivities
    : combinedActivities.slice(0, MAX_COLLAPSED_ITEMS);
  const visibleDrives = visibleCombined.filter((a) => a.kind === "drive").map((a) => a.data);
  const visibleRequests = visibleCombined.filter((a) => a.kind === "request").map((a) => a.data);

  const handleExportReport = () => {
    // Wire this up to your export/report-generation service.
    console.log("Export Report clicked for", selectedMonth);
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6 font-['Google_Sans',_sans-serif]"
    >
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-slate-400 text-sm mt-1 font-medium">
            Monitor blood collection performance and historical records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportReport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer shadow-sm"
          >
            <FiDownload className="w-4 h-4 text-slate-400" />
            Export Report
          </button>
          <button
            onClick={handlePrintReport}
            style={{ background: RED_GRADIENT }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-sm font-bold shadow-sm hover:opacity-95 transition-all cursor-pointer"
          >
            <FiPrinter className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* REPORT PERIOD SELECTOR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Report Period</h2>
          <p className="text-sm text-slate-400 font-medium mt-1">
            Select a period to view the consolidated collection and activity report.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 bg-slate-100 rounded-full p-1">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedPeriod(tab.key)}
                className={`px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedPeriod === tab.key
                    ? "bg-white text-[#C8102E] shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <button
              onClick={() => setIsMonthDropdownOpen((o) => !o)}
              className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer whitespace-nowrap"
            >
              <FiCalendar className="w-4 h-4 text-[#C8102E]" />
              {selectedMonth}
              <FiChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isMonthDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            <AnimatePresence>
              {isMonthDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setIsMonthDropdownOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute right-0 mt-2 w-44 bg-white border border-slate-100 rounded-xl shadow-lg p-1.5 z-40"
                  >
                    {AVAILABLE_MONTHS.map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          setSelectedMonth(m);
                          setIsMonthDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-bold text-left cursor-pointer transition-colors ${
                          selectedMonth === m ? "text-[#C8102E] bg-red-50/60" : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {m}
                        {selectedMonth === m && <FiCheck className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* BLOOD COLLECTION SUMMARY */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6">
          <h3 className="text-base font-black text-slate-800 tracking-tight">Blood Collection Summary</h3>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            Verified blood units collected during {selectedMonth}
          </p>
          <span className="block w-6 h-[3px] rounded-full bg-[#C8102E] mt-3 mb-5" />

          <div className="grid grid-cols-4 gap-x-2 gap-y-3">
            {BLOOD_SUMMARY.map((b) => (
              <BloodBagVisual key={b.type} type={b.type} level={b.level} status={b.status} units={b.units} />
            ))}
          </div>

          {/* STAT SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7">
            <SummaryStatCard icon={FiTarget} tint="red" label="Total Collected">
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-black text-slate-800">{COLLECTION_STATS.totalCollected}</span>
                <span className="text-xs font-bold text-slate-400">units</span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                of {COLLECTION_STATS.monthlyTarget}-unit monthly target
              </p>
              <div className="h-1.5 w-full bg-red-100 rounded-full overflow-hidden mt-2.5">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${targetPercent}%`, background: RED_GRADIENT }}
                />
              </div>
              <p className="text-[10px] text-slate-400 font-bold mt-1.5">
                {COLLECTION_STATS.totalCollected}/{COLLECTION_STATS.monthlyTarget} · {remaining} remaining
              </p>
            </SummaryStatCard>

            <SummaryStatCard icon={FiTrendingUp} tint="emerald" label="Most Collected">
              <p className="text-2xl font-black text-emerald-600 mt-1">{COLLECTION_STATS.mostCollected.type}</p>
              <p className="text-xs font-bold text-slate-600 mt-0.5">
                {COLLECTION_STATS.mostCollected.units} collected
              </p>
              <p className="text-[11px] text-emerald-500/80 font-semibold mt-2">Highest this period</p>
            </SummaryStatCard>

            <SummaryStatCard icon={FiAlertTriangle} tint="rose" label="Lowest Collection">
              <p className="text-2xl font-black text-rose-600 mt-1">{COLLECTION_STATS.lowestCollection.type}</p>
              <p className="text-xs font-bold text-slate-600 mt-0.5">
                {COLLECTION_STATS.lowestCollection.units} units collected
              </p>
              <p className="text-[11px] text-rose-400 font-semibold mt-2">Needs attention</p>
            </SummaryStatCard>
          </div>

          {/* LEGEND */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-4">
              <LegendItem dot="bg-rose-500" label="LOW" description="Below threshold" />
              <LegendItem dot="bg-amber-500" label="NORMAL" description="Within range" />
              <LegendItem dot="bg-emerald-500" label="HIGH" description="Above range" />
            </div>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-300 font-semibold">
              <FiInfo className="w-3 h-3" /> Hover a bag for details
            </span>
          </div>
        </div>

        {/* ACTIVITIES THIS PERIOD */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0">
                <FiCalendar className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-800 tracking-tight">Activities This Period</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Activities recorded in {selectedMonth}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-black text-slate-800 leading-none">{totalActivities}</p>
              <p className="text-[11px] text-slate-400 font-bold mt-1">activities</p>
            </div>
          </div>
          <span className="block w-6 h-[3px] rounded-full bg-[#C8102E] mt-3 mb-5" />

          {/* DONATION DRIVES */}
          <div>
            <div className="flex items-center justify-between px-1">
              <p className="flex items-center gap-1.5 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                <FiUsers className="w-3 h-3" /> Donation Drives
              </p>
              <p className="text-xs text-slate-400 font-bold">{DONATION_DRIVES.length} drives</p>
            </div>
            <div className="space-y-2.5 mt-2.5">
              {visibleDrives.map((drive) => (
                <DriveActivityRow key={drive.id} drive={drive} onView={(d) => console.log("View drive:", d)} />
              ))}
            </div>
          </div>

          {/* BLOOD REQUESTS */}
          <div className="mt-6">
            <div className="flex items-center justify-between px-1">
              <p className="flex items-center gap-1.5 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                <FiDroplet className="w-3 h-3" /> Blood Requests
              </p>
              <p className="text-xs text-slate-400 font-bold">{BLOOD_REQUESTS.length} requests</p>
            </div>
            <div className="space-y-2.5 mt-2.5">
              {visibleRequests.map((request) => (
                <RequestActivityRow key={request.id} request={request} onView={(r) => console.log("View request:", r)} />
              ))}
            </div>
          </div>

          {/* VIEW ALL / SHOW LESS */}
          <button
            onClick={() => setShowAllActivities((s) => !s)}
            className="w-full flex items-center justify-center gap-2 mt-6 py-2.5 rounded-full border border-[#C8102E] text-[#C8102E] text-sm font-bold hover:bg-red-50 transition-all cursor-pointer"
          >
            {showAllActivities ? (
              <>
                <FiChevronUp className="w-4 h-4" /> Show Less
              </>
            ) : (
              <>
                <FiCalendar className="w-4 h-4" /> View All Activities <FiArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}