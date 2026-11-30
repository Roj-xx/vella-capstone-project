import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiDownload,
  FiPrinter,
  FiCalendar,
  FiChevronDown,
  FiChevronUp,
  FiChevronLeft,
  FiChevronRight,
  FiCheck,
  FiMapPin,
  FiUsers,
  FiDroplet,
  FiArrowRight,
  FiTrendingUp,
  FiAlertTriangle,
  FiInfo,
  FiRefreshCw,
  FiX,
} from "react-icons/fi";

import BloodBagIcon from "../assets/images/Illustrations/BloodBag.svg";
import TotalCollectedIcon from "../assets/images/Icons/ActiveBloodRequests-Red.png";
import { fetchAnalyticsReport } from "../lib/analytics";
import { downloadExport } from "../lib/exportUtils";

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

const BLOOD_STOCK_LIMIT = 15;

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const CALENDAR_MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// --- ACTIVITY STATUS PILL COLORS ---
const ACTIVITY_STATUS = {
  completed: { bg: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-500", label: "Completed" },
  fulfilled: { bg: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-500", label: "Fulfilled" },
  upcoming: { bg: "bg-blue-50", text: "text-blue-600", dot: "bg-blue-500", label: "Upcoming" },
  full: { bg: "bg-rose-50", text: "text-rose-600", dot: "bg-rose-500", label: "Full" },
  ongoing: { bg: "bg-amber-50", text: "text-amber-600", dot: "bg-amber-500", label: "Ongoing" },
  rescheduled: { bg: "bg-amber-50", text: "text-amber-600", dot: "bg-amber-500", label: "Rescheduled" },
  processing: { bg: "bg-yellow-50", text: "text-yellow-600", dot: "bg-yellow-400", label: "Processing" },
  cancelled: { bg: "bg-slate-100", text: "text-slate-500", dot: "bg-slate-400", label: "Cancelled" },
};

// --- SINGLE BLOOD BAG VISUAL (illustration + live fill level + hover tooltip) ---
const BloodBagVisual = ({ type, level, status, units, showStatus = true }) => {
  const cfg = STOCK_STATUS[status] || STOCK_STATUS.normal;
  const statusLabel = status === "normal" ? "Normal" : status === "low" ? "Low" : "High";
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

      {showStatus ? (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${cfg.bg} ${cfg.label}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
          {statusLabel}
        </span>
      ) : (
        <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-bold text-slate-400">
          {units} units
        </span>
      )}
    </div>
  );
};

// --- STAT SUMMARY CARD (Total Collected / Most Collected / Lowest Collection) ---
const SummaryStatCard = ({ icon: Icon, iconSrc, tint, label, children }) => {
  const gradients = {
    red: "linear-gradient(135deg, #FFFFFF 0%, #FEF2F2 100%)",
    emerald: "linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)",
    rose: "linear-gradient(135deg, #FFF8F8 0%, #FEE2E2 100%)",
  };
  const borderTints = {
    red: "border-red-100",
    emerald: "border-emerald-100",
    rose: "border-rose-100",
  };
  const iconTints = {
    red: "text-[#C8102E]",
    emerald: "text-emerald-600",
    rose: "text-rose-600",
  };
  return (
    <div className={`rounded-2xl border p-4 ${borderTints[tint]}`} style={{ background: gradients[tint] }}>
      <div className={`w-7 h-7 rounded-lg bg-white shadow-sm flex items-center justify-center ${iconTints[tint]}`}>
        {iconSrc ? <img src={iconSrc} alt="" className="w-4 h-4 object-contain" /> : <Icon className="w-3.5 h-3.5" />}
      </div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mt-2.5">{label}</p>
      {children}
    </div>
  );
};

// --- ACTIVITY ROW STATUS PILL ---
const ActivityStatusPill = ({ status }) => {
  const cfg = ACTIVITY_STATUS[status] || ACTIVITY_STATUS.upcoming;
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
      {drive.image ? (
        <img src={drive.image} alt={drive.title} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-rose-50 to-rose-100/60 flex items-center justify-center">
          <FiUsers className="w-7 h-7 text-rose-300" />
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none" style={{ background: BANNER_GRADIENT }} />
      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold text-white bg-white/15 backdrop-blur-sm border border-white/25">
        <span className={`w-1 h-1 rounded-full ${(ACTIVITY_STATUS[drive.status] || ACTIVITY_STATUS.completed).dot}`} />
        {(ACTIVITY_STATUS[drive.status] || ACTIVITY_STATUS.completed).label}
      </span>
    </div>

    <div className="flex-1 min-w-0">
      <h4 className="text-sm font-black text-slate-800 tracking-tight truncate">{drive.title}</h4>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1.5">
        <FiMapPin className="w-3 h-3 text-[#C8102E] shrink-0" />
        <span className="truncate">{drive.location || drive.venue}</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1">
        <FiCalendar className="w-3 h-3 text-slate-300 shrink-0" />
        {drive.date} {drive.time ? `· ${drive.time}` : ""}
      </div>

      <div className="border-t border-slate-100 mt-2.5 pt-2.5 flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs">
          <FiUsers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <b className="font-black text-slate-700">{drive.attended ?? 0}</b>
          <span className="text-slate-400 font-semibold">Attended</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs">
          <FiDroplet className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
          <b className="font-black text-slate-700">{drive.units ?? 0}</b>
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
  <div className="flex items-center gap-4 p-3 rounded-2xl border border-slate-100 hover:bg-slate-50/60 transition-colors">
    <div className="relative w-32 h-[92px] rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/60 border border-rose-100 flex flex-col items-center justify-start pt-5 shrink-0">
      <span className="text-2xl font-black text-[#C8102E] leading-none">{request.bloodType}</span>
      <span className="text-[9px] font-bold text-rose-300 uppercase tracking-wide mt-1">Blood Type</span>
      <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold text-slate-700 bg-white shadow-sm">
        <span className={`w-1.5 h-1.5 rounded-full ${(ACTIVITY_STATUS[request.status] || ACTIVITY_STATUS.completed).dot}`} />
        {(ACTIVITY_STATUS[request.status] || ACTIVITY_STATUS.completed).label}
      </span>
    </div>

    <div className="flex-1 min-w-0">
      <h4 className="text-sm font-black text-slate-800 tracking-tight truncate">{request.title}</h4>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1.5">
        <FiMapPin className="w-3 h-3 text-[#C8102E] shrink-0" />
        <span className="truncate">{request.location || request.venue}</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mt-1">
        <FiCalendar className="w-3 h-3 text-slate-300 shrink-0" />
        {request.date} {request.time ? `· ${request.time}` : ""}
      </div>

      <div className="border-t border-slate-100 mt-2.5 pt-2.5 flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs">
          <FiUsers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <b className="font-black text-slate-700">{request.attended ?? 0}</b>
          <span className="text-slate-400 font-semibold">Donors</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs">
          <FiDroplet className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
          <b className="font-black text-slate-700">{request.units ?? 0}</b>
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

// --- SHARED CHART HEADER STAT (Total / Peak / Lowest, top-right of each chart card) ---
const ChartStat = ({ value, valueClassName, label }) => (
  <div className="text-right">
    <p className={`text-xl font-black leading-none ${valueClassName || "text-slate-800"}`}>{value}</p>
    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wide mt-1 whitespace-nowrap">{label}</p>
  </div>
);

// --- MONTHLY BLOOD DONATION TREND (line chart, area fill, hover reveals a Donation-Drives /
// Blood-Requests split as a mini stacked bar sitting right on the line, plus a detail tooltip —
// same interaction language as Dashboard.jsx's TrendChart). ---
const DonationTrendChart = ({ drives, requests, imported = [], months }) => {
  const [hoverIndex, setHoverIndex] = useState(null);

  const lastActiveIndex = useRef(null);
  if (hoverIndex != null) lastActiveIndex.current = hoverIndex;
  const activeIndex = hoverIndex != null ? hoverIndex : lastActiveIndex.current;
  const isActive = hoverIndex != null;
  const glide = { duration: 0.28, ease: [0.22, 1, 0.36, 1] };

  const W = 760, H = 220, padL = 32, padR = 8, padT = 10, padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const data = months.map((_, i) =>
    drives[i] != null || requests[i] != null || imported[i] != null
      ? (drives[i] || 0) + (requests[i] || 0) + (imported[i] || 0)
      : null
  );

  const recorded = data.map((v, i) => (v != null ? { i, v } : null)).filter(Boolean);
  const maxVal = Math.max(...recorded.map((p) => p.v));
  const yMax = Math.ceil(maxVal / 40) * 40 || 40;
  const ticks = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i);

  const xFor = (i) => padL + (i / (months.length - 1)) * plotW;
  const yFor = (v) => padT + plotH - (v / yMax) * plotH;
  const hitWidth = plotW / (months.length - 1);
  const colWidth = hitWidth;
  const barWidth = Math.min(colWidth * 0.46, 34);

  const linePath = recorded.map((p, idx) => `${idx === 0 ? "M" : "L"} ${xFor(p.i)} ${yFor(p.v)}`).join(" ");
  const areaPath = recorded.length
    ? `${linePath} L ${xFor(recorded[recorded.length - 1].i)} ${padT + plotH} L ${xFor(recorded[0].i)} ${padT + plotH} Z`
    : "";

  const activeVal = activeIndex != null ? data[activeIndex] : null;
  const activeDrives = activeIndex != null ? drives[activeIndex] || 0 : 0;
  const activeRequests = activeIndex != null ? requests[activeIndex] || 0 : 0;
  const baseY = padT + plotH;
  const activeRequestsH = activeVal != null ? (activeRequests / yMax) * plotH : 0;
  const activeDrivesH = activeVal != null ? (activeDrives / yMax) * plotH : 0;
  const activeRequestsY = baseY - activeRequestsH;
  const activeDrivesY = activeRequestsY - activeDrivesH;
  const activeImported = activeIndex != null ? imported[activeIndex] || 0 : 0;
  const activeImportedH = activeVal != null ? (activeImported / yMax) * plotH : 0;
  const activeImportedY = activeDrivesY - activeImportedH;
  const cx = activeIndex != null ? xFor(activeIndex) : 0;
  const flipTooltip = activeIndex != null && activeIndex / (months.length - 1) > 0.72;

  return (
    <div className="relative w-full" style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="donationTrendFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#C8102E" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#C8102E" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={yFor(t)} y2={yFor(t)} stroke="#F1F5F9" strokeWidth="1" />
            <text x={padL - 6} y={yFor(t) + 3} textAnchor="end" fontSize="9" fontWeight="700" fill="#94A3B8">
              {t}
            </text>
          </g>
        ))}

        {months.map((m, i) => (
          <text
            key={m}
            x={xFor(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill={hoverIndex === i ? "#C8102E" : "#94A3B8"}
          >
            {m}
          </text>
        ))}

        {areaPath && <path d={areaPath} fill="url(#donationTrendFill)" />}
        {linePath && (
          <path d={linePath} fill="none" stroke="#C8102E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {recorded.map((p) => (
          <motion.circle
            key={p.i}
            cx={xFor(p.i)}
            cy={yFor(p.v)}
            r="3.5"
            fill="white"
            stroke="#C8102E"
            strokeWidth="2"
            animate={{ opacity: p.i === hoverIndex ? 0 : 1 }}
            transition={{ duration: 0.16 }}
          />
        ))}

        {activeVal != null && (
          <>
            <motion.rect
              animate={{ x: cx - colWidth * 0.42, width: colWidth * 0.84, opacity: isActive ? 1 : 0 }}
              transition={glide}
              y={padT}
              height={plotH}
              rx="6"
              fill="#C8102E"
              fillOpacity="0.06"
            />
            <motion.rect
              animate={{ x: cx - barWidth / 2, y: activeDrivesY, width: barWidth, height: Math.max(activeDrivesH, 0), opacity: isActive ? 1 : 0 }}
              transition={glide}
              rx="3"
              fill="#C8102E"
            />
            <motion.rect
              animate={{ x: cx - barWidth / 2, y: activeRequestsY, width: barWidth, height: Math.max(activeRequestsH, 0), opacity: isActive ? 1 : 0 }}
              transition={glide}
              rx="3"
              fill="#F59E0B"
            />
            <motion.rect
              animate={{ x: cx - barWidth / 2, y: activeImportedY, width: barWidth, height: Math.max(activeImportedH, 0), opacity: isActive ? 1 : 0 }}
              transition={glide}
              rx="3"
              fill="#7C3AED"
            />
            {activeImportedH > 14 && (
              <motion.text
                animate={{ x: cx, y: activeImportedY + activeImportedH / 2 + 4, opacity: isActive ? 1 : 0 }}
                transition={glide}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="white"
              >
                {activeImported}
              </motion.text>
            )}
            {activeDrivesH > 14 && (
              <motion.text
                animate={{ x: cx, y: activeDrivesY + activeDrivesH / 2 + 4, opacity: isActive ? 1 : 0 }}
                transition={glide}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="white"
              >
                {activeDrives}
              </motion.text>
            )}
            {activeRequestsH > 14 && (
              <motion.text
                animate={{ x: cx, y: activeRequestsY + activeRequestsH / 2 + 4, opacity: isActive ? 1 : 0 }}
                transition={glide}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="white"
              >
                {activeRequests}
              </motion.text>
            )}
            <motion.circle
              animate={{ cx, cy: activeImportedY, opacity: isActive ? 1 : 0 }}
              transition={glide}
              r="4"
              fill="white"
              stroke="#C8102E"
              strokeWidth="2.5"
            />
          </>
        )}

        {recorded.map((p) => (
          <rect
            key={`hit-${p.i}`}
            x={xFor(p.i) - hitWidth / 2}
            y={padT}
            width={hitWidth}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => setHoverIndex(p.i)}
            onMouseLeave={() => setHoverIndex((cur) => (cur === p.i ? null : cur))}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>

      {activeVal != null && (
        <motion.div
          animate={{
            opacity: isActive ? 1 : 0,
            y: isActive ? 0 : 4,
            scale: isActive ? 1 : 0.98,
            ...(flipTooltip
              ? { right: `${100 - ((cx - barWidth / 2 - 14) / W) * 100}%`, left: "auto" }
              : { left: `${((cx + barWidth / 2 + 14) / W) * 100}%`, right: "auto" }),
            top: `${(yFor(activeVal) / H) * 100}%`,
          }}
          transition={glide}
          className="absolute pointer-events-none z-10 bg-white rounded-2xl shadow-xl border border-slate-100 px-4 py-3.5 w-[190px]"
          style={{ transform: "translateY(-10%)" }}
        >
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">{months[activeIndex]}</p>
          <p className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-slate-800 leading-none">{activeVal}</span>
            <span className="text-[11px] font-semibold text-slate-400">units total</span>
          </p>
          <div className="mt-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="w-2 h-2 rounded-[3px] shrink-0 bg-[#C8102E]" />
                Donation Drives
              </span>
              <span className="text-xs font-black text-slate-800">{activeDrives}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="w-2 h-2 rounded-[3px] shrink-0 bg-amber-500" />
                Blood Requests
              </span>
              <span className="text-xs font-black text-slate-800">{activeRequests}</span>
            </div>
            {activeImported > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-[3px] shrink-0 bg-violet-600" />
                  Past donations
                </span>
                <span className="text-xs font-black text-slate-800">{activeImported}</span>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

// --- MONTHLY DONOR TURNOUT (stacked bar chart, hover reveals the same detail tooltip) ---
const DonorTurnoutChart = ({ drives, requests, months }) => {
  const [hoverIndex, setHoverIndex] = useState(null);

  const W = 760, H = 220, padL = 32, padR = 8, padT = 10, padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const combined = months.map((_, i) =>
    drives[i] != null || requests[i] != null ? (drives[i] || 0) + (requests[i] || 0) : null
  );
  const recordedIdx = combined.map((v, i) => (v != null ? i : null)).filter((i) => i !== null);
  const maxVal = Math.max(...recordedIdx.map((i) => combined[i]));
  const yMax = Math.ceil(maxVal / 50) * 50 || 50;
  const ticks = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i);

  const colWidth = plotW / months.length;
  const barWidth = colWidth * 0.48;
  const xForCenter = (i) => padL + colWidth * i + colWidth / 2;
  const yFor = (v) => padT + plotH - (v / yMax) * plotH;
  const baseY = padT + plotH;
  const flipTooltip = hoverIndex != null && hoverIndex / (months.length - 1) > 0.72;

  return (
    <div className="relative w-full" style={{ height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="barDrivesFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#9F0C22" />
          </linearGradient>
          <linearGradient id="barRequestsFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={yFor(t)} y2={yFor(t)} stroke="#F1F5F9" strokeWidth="1" />
            <text x={padL - 6} y={yFor(t) + 3} textAnchor="end" fontSize="9" fontWeight="700" fill="#94A3B8">
              {t}
            </text>
          </g>
        ))}

        {months.map((m, i) => (
          <text
            key={m}
            x={xForCenter(i)}
            y={H - 8}
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill={hoverIndex === i ? "#C8102E" : "#94A3B8"}
          >
            {m}
          </text>
        ))}

        {hoverIndex != null && (
          <rect
            x={xForCenter(hoverIndex) - colWidth * 0.42}
            y={padT}
            width={colWidth * 0.84}
            height={plotH}
            rx="6"
            fill="#C8102E"
            fillOpacity="0.06"
          />
        )}

        {recordedIdx.map((i) => {
          const reqH = ((requests[i] || 0) / yMax) * plotH;
          const driveH = ((drives[i] || 0) / yMax) * plotH;
          const reqY = baseY - reqH;
          const driveY = reqY - driveH;
          const isActive = hoverIndex === i;
          return (
            <g key={i} opacity={isActive ? 1 : 0.92} className="transition-opacity duration-150">
              <rect x={xForCenter(i) - barWidth / 2} y={reqY} width={barWidth} height={reqH} fill="url(#barRequestsFill)" />
              <rect
                x={xForCenter(i) - barWidth / 2}
                y={driveY}
                width={barWidth}
                height={driveH}
                fill="url(#barDrivesFill)"
                rx="2.5"
              />
            </g>
          );
        })}

        {recordedIdx.map((i) => (
          <rect
            key={`hit-${i}`}
            x={padL + colWidth * i}
            y={padT}
            width={colWidth}
            height={plotH}
            fill="transparent"
            onMouseEnter={() => setHoverIndex(i)}
            onMouseLeave={() => setHoverIndex(null)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>

      {hoverIndex != null && (
        <div
          className="absolute pointer-events-none z-10 bg-white rounded-2xl shadow-xl border border-slate-100 px-4 py-3.5 w-[190px]"
          style={{
            ...(flipTooltip
              ? { right: `${100 - ((xForCenter(hoverIndex) - barWidth / 2 - 14) / W) * 100}%`, left: "auto" }
              : { left: `${((xForCenter(hoverIndex) + barWidth / 2 + 14) / W) * 100}%`, right: "auto" }),
            top: `${(yFor(combined[hoverIndex]) / H) * 100}%`,
            transform: "translateY(-10%)",
          }}
        >
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">{months[hoverIndex]}</p>
          <p className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-slate-800 leading-none">{combined[hoverIndex]}</span>
            <span className="text-[11px] font-semibold text-slate-400">participants</span>
          </p>
          <div className="mt-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="w-2 h-2 rounded-[3px] shrink-0 bg-[#C8102E]" />
                Donation Drives
              </span>
              <span className="text-xs font-black text-slate-800">{drives[hoverIndex] || 0}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="w-2 h-2 rounded-[3px] shrink-0 bg-amber-500" />
                Blood Requests
              </span>
              <span className="text-xs font-black text-slate-800">{requests[hoverIndex] || 0}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- LEGEND DOT ---
const LegendItem = ({ dot, label, description }) => (
  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
    <span className="font-black text-slate-500">{label}</span> — {description}
  </span>
);

// --- CUSTOM RANGE CALENDAR (popup used by the Custom Range date-picker) ---
const isSameDay = (a, b) =>
  a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const MiniCalendar = ({ viewDate, onPrevMonth, onNextMonth, startDate, endDate, today, onSelectDay }) => {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const startWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const isInRange = (d) => startDate && endDate && d > startDate && d < endDate;

  let footer = "Select a start date";
  if (startDate && !endDate) footer = "Select an end date";
  else if (startDate && endDate) footer = null;

  return (
    <div className="w-[320px]">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={onPrevMonth}
          className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
        >
          <FiChevronLeft className="w-3.5 h-3.5" />
        </button>
        <p className="text-sm font-black text-slate-800">
          {CALENDAR_MONTH_LABELS[month]} {year}
        </p>
        <button
          onClick={onNextMonth}
          className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
        >
          <FiChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {WEEKDAY_LABELS.map((w) => (
          <span key={w} className="text-center text-[10px] font-bold text-slate-400 uppercase pb-1">
            {w}
          </span>
        ))}
        {cells.map((d, idx) => {
          if (!d) return <span key={`blank-${idx}`} />;
          const selected = isSameDay(d, startDate) || isSameDay(d, endDate);
          const isToday = isSameDay(d, today);
          return (
            <button
              key={d.toISOString()}
              onClick={() => onSelectDay(d)}
              className={`relative h-8 w-8 mx-auto flex items-center justify-center rounded-full text-sm font-semibold cursor-pointer transition-colors ${
                selected
                  ? "bg-[#C8102E] text-white"
                  : isInRange(d)
                  ? "bg-red-50 text-[#C8102E]"
                  : isToday
                  ? "text-[#C8102E]"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {d.getDate()}
              {isToday && !selected && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-[#C8102E]" />}
            </button>
          );
        })}
      </div>

      {footer && <p className="text-center text-xs text-slate-400 font-semibold mt-3">{footer}</p>}
    </div>
  );
};

// --- EXPORT REPORT MODAL (PDF / Excel, mirroring the other bulk-export modals) ---
const ExportReportModal = ({ isOpen, onClose, onExport }) => {
  const [format, setFormat] = useState("pdf");

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-[440px] bg-white rounded-[28px] overflow-hidden shadow-2xl z-10 font-['Google_Sans',_sans-serif]"
          >
            {/* Header */}
            <div className="p-6 pb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-rose-50 flex items-center justify-center border border-rose-100/50 shrink-0">
                  <FiDownload className="w-4.5 h-4.5 text-[#C8102E]" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight leading-tight">
                    Export Report
                  </h2>
                  <p className="text-xs font-medium text-slate-400 mt-0.5">
                    Generate an official report for the selected period.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all cursor-pointer shrink-0"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 pb-2 space-y-5">
              <div className="space-y-2">
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Export Format
                </span>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setFormat("pdf")}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      format === "pdf" ? "border-2 border-[#C8102E] bg-rose-50/50" : "border-slate-100 bg-white"
                    }`}
                  >
                    <span className={`font-black text-sm ${format === "pdf" ? "text-[#C8102E]" : "text-slate-800"}`}>PDF</span>
                    <div>
                      <span className="text-sm font-bold text-slate-800">.pdf</span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Best for printing and official documentation.
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat("excel")}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      format === "excel" ? "border-2 border-[#C8102E] bg-emerald-50/50" : "border-slate-100 bg-white"
                    }`}
                  >
                    <span className={`font-black text-sm ${format === "excel" ? "text-emerald-600" : "text-slate-800"}`}>Excel</span>
                    <div>
                      <span className="text-sm font-bold text-slate-800">.xlsx</span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Best for record keeping and spreadsheet analysis.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-5 mt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-slate-500 hover:text-slate-700 text-sm font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onExport(format);
                  onClose();
                }}
                style={{ background: RED_GRADIENT }}
                className="px-5 py-2.5 text-white text-sm font-bold rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <FiDownload className="w-4 h-4" />
                Export Report
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const toIsoDate = (date) => {
  if (!date) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Builds the per-type stock rows from the backend's counts (limits mirror the Dashboard).
const buildStockRows = (bloodTypes) =>
  bloodTypes.map(({ type, units }) => {
    const level = BLOOD_STOCK_LIMIT ? Math.min(100, (units / BLOOD_STOCK_LIMIT) * 100) : 0;
    const status =
      units <= 4 ? "low" : units >= 5 && units <= 10 ? "normal" : "high";
    return { type, units, level: Math.round(level * 10) / 10, status };
  });

export default function ReportsAnalytics() {
  const navigate = useNavigate();

  const today = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, []);

  const defaultMonthName = CALENDAR_MONTH_LABELS[today.getMonth()];
  const defaultYear = today.getFullYear();

  const [selectedPeriod, setSelectedPeriod] = useState("monthly");
  const [selectedMonthName, setSelectedMonthName] = useState(defaultMonthName);
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [isPeriodPickerOpen, setIsPeriodPickerOpen] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(null);
  const [customEndDate, setCustomEndDate] = useState(null);
  const [isCustomCalendarOpen, setIsCustomCalendarOpen] = useState(false);
  const [calendarViewDate, setCalendarViewDate] = useState(today);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const formatShortDate = (d) =>
    d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;

  const handleSelectCustomDay = (day) => {
    if (!customStartDate || (customStartDate && customEndDate)) {
      setCustomStartDate(day);
      setCustomEndDate(null);
    } else if (day < customStartDate) {
      setCustomStartDate(day);
    } else {
      setCustomEndDate(day);
      setIsCustomCalendarOpen(false);
    }
  };

  const goToPrevMonth = () => setCalendarViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const goToNextMonth = () => setCalendarViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const loadReport = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    let query = null;
    if (selectedPeriod === "monthly") {
      query = { period: "monthly", year: selectedYear, monthName: selectedMonthName };
    } else if (selectedPeriod === "yearly") {
      query = { period: "yearly", year: selectedYear };
    } else if (selectedPeriod === "custom" && customStartDate) {
      query = {
        period: "custom",
        from: toIsoDate(customStartDate),
        to: customEndDate ? toIsoDate(customEndDate) : null,
      };
    }

    if (!query) {
      setReport(null);
      setLoading(false);
      return;
    }

    try {
      const data = await fetchAnalyticsReport(query);
      setReport(data);
    } catch (error) {
      setLoadError(error.response?.data?.message || "Unable to load the report. Please try again.");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod, selectedMonthName, selectedYear, customStartDate, customEndDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const isMonthlyView = selectedPeriod === "monthly";

  const bloodTypes = report?.summary?.bloodTypes || [];
  const stockRows = buildStockRows(bloodTypes);

  const totalCollected = report?.summary?.totalCollected ?? 0;
  const monthlyTarget = report?.summary?.monthlyTarget ?? 120;
  const remaining = report?.summary?.remaining ?? 0;
  const projectedMonthEnd = report?.summary?.projectedMonthEnd ?? null;
  const targetPercent = monthlyTarget
    ? Math.round((totalCollected / monthlyTarget) * 1000) / 10
    : 0;
  const mostCollected = report?.summary?.mostCollected || null;
  const lowestCollection = report?.summary?.lowestCollection || null;

  const drives = report?.activities?.drives || [];
  const requests = report?.activities?.requests || [];
  const totalActivities = report?.activities?.total ?? drives.length + requests.length;

  // Collapsed view shows the first few activities overall (drives first, then requests).
  const MAX_COLLAPSED_ITEMS = 3;
  const combinedActivities = [
    ...drives.map((d) => ({ kind: "drive", data: d })),
    ...requests.map((r) => ({ kind: "request", data: r })),
  ];
  const visibleCombined = showAllActivities
    ? combinedActivities
    : combinedActivities.slice(0, MAX_COLLAPSED_ITEMS);
  const visibleDrives = visibleCombined.filter((a) => a.kind === "drive").map((a) => a.data);
  const visibleRequests = visibleCombined.filter((a) => a.kind === "request").map((a) => a.data);

  // Trend stats
  const trendMonths = report?.trend?.months || ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const trendCombined = report?.trend?.combined || Array(12).fill(null);
  const trendDrives = report?.trend?.drives || Array(12).fill(null);
  const trendRequests = report?.trend?.requests || Array(12).fill(null);
  const trendImported = report?.trend?.imported || Array(12).fill(null);
  const trendYear = report?.trend?.year || defaultYear;

  const recordedTrend = trendCombined.map((v, i) => (v != null ? { i, v } : null)).filter(Boolean);
  const trendTotal = recordedTrend.reduce((sum, p) => sum + p.v, 0);
  const trendPeak = recordedTrend.reduce((a, b) => (b.v > a.v ? b : a), recordedTrend[0] || { i: 0, v: 0 });
  const trendLowest = recordedTrend.reduce((a, b) => (b.v < a.v ? b : a), recordedTrend[0] || { i: 0, v: 0 });

  // Turnout stats
  const turnoutDrivesArr = report?.turnout?.drives || Array(12).fill(null);
  const turnoutRequestsArr = report?.turnout?.requests || Array(12).fill(null);
  const recordedTurnout = trendMonths.map((_, i) =>
    turnoutDrivesArr[i] != null || turnoutRequestsArr[i] != null
      ? { i, v: (turnoutDrivesArr[i] || 0) + (turnoutRequestsArr[i] || 0) }
      : null
  ).filter(Boolean);
  const turnoutTotal = recordedTurnout.reduce((sum, p) => sum + p.v, 0);
  const turnoutPeak = recordedTurnout.reduce((a, b) => (b.v > a.v ? b : a), recordedTurnout[0] || { i: 0, v: 0 });
  const turnoutLowest = recordedTurnout.reduce((a, b) => (b.v < a.v ? b : a), recordedTurnout[0] || { i: 0, v: 0 });

  // Data-driven dropdown options (falls back to the current month/year).
  const availableYears = report?.filters?.availableYears?.length
    ? report.filters.availableYears
    : [defaultYear];

  const periodLabel = useMemo(() => {
    if (selectedPeriod === "monthly") return `${selectedMonthName} ${selectedYear}`;
    if (selectedPeriod === "yearly") return String(selectedYear);
    if (customStartDate) {
      return `${formatShortDate(customStartDate)} – ${formatShortDate(customEndDate) || "present"}`;
    }
    return "Custom Range";
  }, [selectedPeriod, selectedMonthName, selectedYear, customStartDate, customEndDate]);

  const handleExport = (format) => {
    const ext = format === "pdf" ? "pdf" : "xlsx";

    const headers = ["Blood Type", "Units Collected", "Level", "Status"];
    const rows = stockRows.map((s) => [
      s.type,
      s.units,
      `${s.level}%`,
      isMonthlyView ? (s.status === "normal" ? "Normal" : s.status === "low" ? "Low" : "High") : "—",
    ]);
    rows.push(["TOTAL", totalCollected, "", ""]);

    const recordHeaders = ["Title", "Location", "Date", "Attended", "Units", "Status"];
    const recordRows = [
      ...drives.map((d) => [d.title, d.location, d.date, d.attended, d.units, d.status]),
      ...requests.map((r) => [r.title, r.location, r.date, r.attended, r.units, r.status]),
    ];

    downloadExport({
      format,
      fileName: `Reports & Analytics (${periodLabel.replace(/\s/g, "_")}).${ext}`,
      sheetName: "Collection Report",
      title: "VELLA — Reports & Analytics",
      subtitle: `Period: ${periodLabel}`,
      orientation: "landscape",
      headers,
      rows,
    });

    if (recordRows.length) {
      downloadExport({
        format,
        fileName: `Activities (${periodLabel.replace(/\s/g, "_")}).${ext}`,
        sheetName: "Activities",
        title: "VELLA — Activities Report",
        subtitle: `Period: ${periodLabel}`,
        orientation: "landscape",
        headers: recordHeaders,
        rows: recordRows,
      });
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleViewDrive = (drive) => {
    if (!drive?.driveId) return;
    const [startTime, endTime] = (drive.time || "").split(" - ");
    navigate(`/system-user/drives/records/${drive.driveId}`, {
      state: {
        record: {
          driveId: drive.driveId,
          title: drive.title,
          bannerImage: drive.image,
          municipality: drive.municipality,
          venue: drive.venue,
          driveDate: drive.date,
          startTime,
          endTime: endTime || startTime,
          status: drive.status,
        },
      },
    });
  };

  const handleViewRequest = (request) => {
    if (!request?.requestId) return;
    navigate(`/system-user/requests/records/${request.requestId}`, {
      state: {
        record: {
          id: request.requestId,
          requestId: request.requestId,
          title: request.title,
          bloodType: request.bloodType,
          location: `${request.municipality} - ${request.venue}`,
          date: request.date,
          time: request.time,
          status: request.status,
        },
      },
    });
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
            onClick={() => setShowExportModal(true)}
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
      <div>
        <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Report Period</h2>
        <p className="text-sm text-slate-400 font-medium mt-1">
          Select a period to view the consolidated collection and activity report.
        </p>

        <div className="flex flex-wrap items-center gap-3 mt-4">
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

          {/* MONTHLY / YEARLY — two-column scrollable picker (Month | Year) */}
          {(selectedPeriod === "monthly" || selectedPeriod === "yearly") && (
            <div className="relative">
              <button
                onClick={() => setIsPeriodPickerOpen((o) => !o)}
                className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 bg-white rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer whitespace-nowrap"
              >
                <FiCalendar className="w-4 h-4 text-[#C8102E]" />
                {selectedPeriod === "monthly" ? `${selectedMonthName} ${selectedYear}` : selectedYear}
                <FiChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isPeriodPickerOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {isPeriodPickerOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setIsPeriodPickerOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute left-0 mt-2 w-72 bg-white border border-slate-100 rounded-xl shadow-lg p-3 z-40"
                    >
                      <div className="flex gap-3">
                        {/* MONTH column (scrollable) */}
                        {selectedPeriod === "monthly" && (
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5 px-1">Month</p>
                            <div className="max-h-64 overflow-y-auto pr-1 space-y-0.5">
                              {CALENDAR_MONTH_LABELS.map((name) => (
                                <button
                                  key={name}
                                  onClick={() => setSelectedMonthName(name)}
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm text-left cursor-pointer transition-colors ${
                                    selectedMonthName === name ? "text-[#C8102E] bg-red-50/60 font-bold" : "text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  {name}
                                  {selectedMonthName === name && <FiCheck className="w-3.5 h-3.5 shrink-0" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* YEAR column (scrollable) */}
                        <div className="w-28 shrink-0">
                          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5 px-1">Year</p>
                          <div className="max-h-64 overflow-y-auto pr-1 space-y-0.5">
                            {availableYears.map((year) => {
                              const isActive = year === today.getFullYear();
                              return (
                                <button
                                  key={year}
                                  onClick={() => setSelectedYear(year)}
                                  className={`w-full flex items-center justify-between gap-1 px-2.5 py-2 rounded-lg text-left cursor-pointer transition-colors ${
                                    selectedYear === year ? "bg-red-50/60" : "hover:bg-slate-50"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5">
                                    <span className={`text-sm font-bold ${selectedYear === year ? "text-[#C8102E]" : "text-slate-700"}`}>
                                      {year}
                                    </span>
                                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                                  </span>
                                  {selectedYear === year && <FiCheck className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* CUSTOM RANGE — start/end date pills + calendar popup */}
          {selectedPeriod === "custom" && (
            <div className="relative flex items-center gap-2">
              <button
                onClick={() => setIsCustomCalendarOpen((o) => !o)}
                className={`px-4 py-2.5 border rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  customStartDate ? "text-slate-700 border-slate-200 bg-white" : "text-slate-400 border-[#C8102E]/50 bg-white"
                }`}
              >
                {formatShortDate(customStartDate) || "Start Date"}
              </button>
              <span className="text-slate-300 font-bold">—</span>
              <button
                onClick={() => setIsCustomCalendarOpen((o) => !o)}
                className={`px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-bold bg-white transition-all cursor-pointer whitespace-nowrap ${
                  customEndDate ? "text-slate-700" : "text-slate-400"
                }`}
              >
                {formatShortDate(customEndDate) || "End Date"}
              </button>

              <AnimatePresence>
                {isCustomCalendarOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setIsCustomCalendarOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute left-0 mt-2 bg-white border border-slate-100 rounded-2xl shadow-lg p-4 z-40"
                    >
                      <MiniCalendar
                        viewDate={calendarViewDate}
                        onPrevMonth={goToPrevMonth}
                        onNextMonth={goToNextMonth}
                        startDate={customStartDate}
                        endDate={customEndDate}
                        today={today}
                        onSelectDay={handleSelectCustomDay}
                      />
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <hr className="border-slate-200" />

      {/* LOADING / ERROR STATE */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <FiRefreshCw className="w-6 h-6 animate-spin text-slate-300 mb-3" />
          <p className="text-sm text-slate-400 font-medium">Compiling report data…</p>
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center justify-center py-16 rounded-2xl border border-dashed border-slate-200">
          <FiAlertTriangle className="w-10 h-10 text-red-400 mb-3" />
          <p className="text-sm font-bold text-slate-700">{loadError}</p>
          <button
            onClick={loadReport}
            className="mt-4 px-5 py-2.5 rounded-full border border-[#C8102E] text-[#C8102E] text-sm font-bold hover:bg-red-50 transition-all cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
            {/* BLOOD COLLECTION SUMMARY */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 h-full flex flex-col">
              <div className="flex-1 flex flex-col">
                <h3 className="text-base font-black text-slate-800 tracking-tight">Blood Collection Summary</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Verified blood units collected during {periodLabel}
                </p>
                <span className="block w-6 h-[3px] rounded-full bg-[#C8102E] mt-3 mb-5" />

                <div className="grid grid-cols-4 gap-x-2 gap-y-3">
                  {stockRows.map((b) => (
                    <BloodBagVisual
                      key={b.type}
                      type={b.type}
                      level={b.level}
                      status={b.status}
                      units={b.units}
                      showStatus={isMonthlyView}
                    />
                  ))}
                </div>

                {/* STAT SUMMARY CARDS */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7">
                  <SummaryStatCard iconSrc={TotalCollectedIcon} tint="red" label="Total Collected">
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-black text-slate-800">{totalCollected}</span>
                      <span className="text-xs font-bold text-slate-400">units</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      of {monthlyTarget}-unit monthly target
                    </p>
                    <div className="h-1.5 w-full bg-red-100 rounded-full overflow-hidden mt-2.5">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min(100, targetPercent)}%`, background: RED_GRADIENT }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold mt-1.5">
                      {totalCollected}/{monthlyTarget} · {remaining} remaining
                    </p>
                    {projectedMonthEnd !== null && (
                      <p className="text-[10px] text-slate-400 font-bold mt-1">
                        On pace for {projectedMonthEnd} of {monthlyTarget} units by month end
                      </p>
                    )}
                  </SummaryStatCard>

                  <SummaryStatCard icon={FiTrendingUp} tint="emerald" label="Most Collected">
                    <p className="text-2xl font-black text-emerald-600 mt-1">
                      {mostCollected ? mostCollected.type : "—"}
                    </p>
                    <p className="text-xs font-bold text-slate-600 mt-0.5">
                      {mostCollected ? `${mostCollected.units} collected` : "No data"}
                    </p>
                    <p className="text-[11px] text-emerald-500/80 font-semibold mt-2">Highest this period</p>
                  </SummaryStatCard>

                  <SummaryStatCard icon={FiAlertTriangle} tint="rose" label="Lowest Collection">
                    <p className="text-2xl font-black text-rose-600 mt-1">
                      {lowestCollection ? lowestCollection.type : "—"}
                    </p>
                    <p className="text-xs font-bold text-slate-600 mt-0.5">
                      {lowestCollection ? `${lowestCollection.units} units collected` : "No data"}
                    </p>
                    <p className="text-[11px] text-rose-400 font-semibold mt-2">Needs attention</p>
                  </SummaryStatCard>
                </div>
              </div>

              {/* LEGEND */}
              {isMonthlyView && stockRows.some((b) => b.units > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-4">
                    <LegendItem dot="bg-rose-500" label="LOW" description="4 units or below" />
                    <LegendItem dot="bg-amber-500" label="NORMAL" description="5 - 10 units" />
                    <LegendItem dot="bg-emerald-500" label="HIGH" description="11 units and above" />
                  </div>
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-300 font-semibold">
                    <FiInfo className="w-3 h-3" /> Hover a bag for details
                  </span>
                </div>
              )}
            </div>

            {/* ACTIVITIES THIS PERIOD */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 h-full flex flex-col">
              <div className="flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0">
                      <FiCalendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-800 tracking-tight">Activities This Period</h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Activities recorded in {periodLabel}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-2xl font-black text-slate-800 leading-none">{totalActivities}</p>
                    <p className="text-[11px] text-slate-400 font-bold mt-1">activities</p>
                  </div>
                </div>
                <span className="block w-6 h-[3px] rounded-full bg-[#C8102E] mt-3 mb-5" />

                {totalActivities === 0 ? (
                  <div className="flex-1 min-h-[220px] flex items-center justify-center rounded-2xl border-2 border-dashed border-slate-200">
                    <p className="text-sm text-slate-400 font-medium text-center px-8">
                      No activities recorded for this period.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* DONATION DRIVES */}
                    {visibleDrives.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between px-1">
                          <p className="flex items-center gap-1.5 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                            <FiUsers className="w-3 h-3" /> Donation Drives
                          </p>
                          <p className="text-xs text-slate-400 font-bold">{drives.length} drives</p>
                        </div>
                        <div className="space-y-2.5 mt-2.5">
                          {visibleDrives.map((drive) => (
                            <DriveActivityRow key={drive.driveId} drive={drive} onView={handleViewDrive} />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* BLOOD REQUESTS */}
                    {visibleRequests.length > 0 && (
                      <div className="mt-6">
                        <div className="flex items-center justify-between px-1">
                          <p className="flex items-center gap-1.5 text-[11px] font-black text-slate-400 uppercase tracking-widest">
                            <FiDroplet className="w-3 h-3" /> Blood Requests
                          </p>
                          <p className="text-xs text-slate-400 font-bold">{requests.length} requests</p>
                        </div>
                        <div className="space-y-2.5 mt-2.5">
                          {visibleRequests.map((request) => (
                            <RequestActivityRow key={request.requestId} request={request} onView={handleViewRequest} />
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* VIEW ALL / SHOW LESS */}
              {combinedActivities.length > MAX_COLLAPSED_ITEMS && (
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
              )}
            </div>
          </div>

          {/* YEARLY TRENDS */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            {/* MONTHLY BLOOD DONATION TREND */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0">
                    <FiTrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800 tracking-tight">Monthly Blood Donation Trend</h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5 max-w-xs">
                      Total verified units collected — Donation Drives + Blood Requests · {trendYear}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-5 shrink-0">
                  <ChartStat value={trendTotal} label="Total Units" />
                  <ChartStat value={trendPeak.v} valueClassName="text-[#C8102E]" label={`Peak · ${trendMonths[trendPeak.i]}`} />
                  <ChartStat value={trendLowest.v} label={`Lowest · ${trendMonths[trendLowest.i]}`} />
                </div>
              </div>
              <span className="block w-6 h-[3px] rounded-full bg-[#C8102E] mt-3 mb-2" />

              <DonationTrendChart drives={trendDrives} requests={trendRequests} imported={trendImported} months={trendMonths} />

              <p className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium mt-2 pt-4 border-t border-slate-100">
                <FiInfo className="w-3 h-3 shrink-0" />
                Months without recorded data are hidden · hover a month for details
              </p>
            </div>

            {/* MONTHLY DONOR TURNOUT */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C8102E] flex items-center justify-center shrink-0">
                    <FiUsers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800 tracking-tight">Monthly Donor Turnout</h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5 max-w-xs">
                      Donor participation across drives and requests · {trendYear}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-5 shrink-0">
                  <ChartStat value={turnoutTotal} label="Total Turnout" />
                  <ChartStat
                    value={turnoutPeak.v}
                    valueClassName="text-[#C8102E]"
                    label={`Peak · ${trendMonths[turnoutPeak.i]}`}
                  />
                  <ChartStat value={turnoutLowest.v} label={`Lowest · ${trendMonths[turnoutLowest.i]}`} />
                </div>
              </div>
              <span className="block w-6 h-[3px] rounded-full bg-[#C8102E] mt-3 mb-2" />

              <DonorTurnoutChart drives={turnoutDrivesArr} requests={turnoutRequestsArr} months={trendMonths} />

              <div className="flex items-center gap-5 mt-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#C8102E]" /> Donation Drives
                </span>
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-amber-500" /> Blood Requests
                </span>
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium mt-3 pt-4 border-t border-slate-100">
                <FiInfo className="w-3 h-3 shrink-0" />
                Based on donors who attended · hover a bar for details
              </p>
            </div>
          </div>
        </>
      )}

      {/* EXPORT MODAL */}
      <ExportReportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
      />
    </motion.div>
  );
}