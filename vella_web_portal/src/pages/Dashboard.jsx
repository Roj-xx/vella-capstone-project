import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiSearch,
  FiChevronDown,
  FiArrowUpRight,
  FiUsers,
  FiCalendar,
  FiArrowUp,
  FiArrowDown,
  FiPlus,
  FiMapPin,
  FiClock,
  FiCheck,
} from "react-icons/fi";

import CheckWhiteIconImg from "../assets/images/Icons/CheckWhite-Icon.png";
import ActiveBloodRequestsIconImg from "../assets/images/Icons/ActiveBloodRequests-Red.png";
import BloodBagIcon from "../assets/images/Illustrations/BloodBag.svg";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { getInitials } from "../lib/nameUtil";

// --- CREATE BLOOD REQUEST MODAL + TOASTS ---
import CreateBloodRequestModal from "../components/modals/RequestBlood/CreateBloodRequest";
import ToastContainer from "../components/toast/ToastContainer";
import NotificationBell from "../components/modals/DashBoard/NotificationBell";
import ProfileMenu from "../components/modals/DashBoard/ProfileMenu";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// --- KPI CARD GRADIENTS (one per metric, matching the reference's four hues) ---
const GRADIENT_DONORS = "linear-gradient(135deg, #7B0017 0%, #F80034 100%)";
const GRADIENT_REQUESTS = "linear-gradient(135deg, #B20053 0%, #FF005D 100%)";
const GRADIENT_DRIVES = "linear-gradient(135deg, #CC0000 0%, #FF9640 100%)";
const GRADIENT_DONATIONS = "linear-gradient(135deg, #920094 0%, #FF006F 100%)";

// --- STATUS COLORS FOR BLOOD STOCK LEVELS ---
const STOCK_STATUS = {
  normal: { dot: "bg-amber-500", label: "text-amber-600", bg: "bg-amber-50", stroke: "#F59E0B", fill: "#F59E0B" },
  low: { dot: "bg-rose-500", label: "text-rose-600", bg: "bg-rose-50", stroke: "#E11D48", fill: "#E11D48" },
  high: { dot: "bg-emerald-500", label: "text-emerald-600", bg: "bg-emerald-50", stroke: "#10B981", fill: "#10B981" },
};

const BLOOD_TYPES = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

// Blood collection overview thresholds (per blood type, for the current month).
// The hospital stores up to 120 bags total, 15 per type. A type is flagged by
// units collected this month: low = 4 and below, normal = 5-10, high = 11+.
const BLOOD_STOCK_LIMIT = 15;

// --- ACTIVE DONATION DRIVE STATUSES (matches the "Active Drives" tab on the Donation Drives page) ---
const ACTIVE_DRIVE_STATUSES = ["upcoming", "full", "ongoing", "processing", "rescheduled"];

// --- NEEDS YOUR ATTENTION: pending donor application row helpers ---
const toAttentionItem = (app) => {  const raw = app.donor?.submittedAt;
  let ts = 0;
  if (raw && typeof raw === "object" && raw._seconds) ts = raw._seconds * 1000;
  else if (raw) {
    const parsed = new Date(raw).getTime();
    if (!Number.isNaN(parsed)) ts = parsed;
  }
  const d = ts ? new Date(ts) : null;
  return {
    id: app.uid || "",
    name: app.profile?.fullName || "Unnamed Donor",
    initial: getInitials(app.profile?.fullName),
    date: d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "",
    time: d ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "",
    sortTime: ts,
  };
};

// Builds the per-blood-type collection row for the Blood Collection Overview.
// `level` drives the bag's liquid fill relative to the 15-bag per-type limit;
// `status` reflects the thresholds set for the current month.
const buildStockRow = (type, units) => {
  const levelPct = BLOOD_STOCK_LIMIT ? Math.min(100, (units / BLOOD_STOCK_LIMIT) * 100) : 0;
  const status =
    units <= 4 ? "low" : units >= 5 && units <= 10 ? "normal" : "high";
  return { type, units, level: Math.round(levelPct * 10) / 10, status };
};

// --- MONTHLY TREND DATA — Donation Drives vs Blood Requests, tracked separately per month.
// Built from verified donation records (see fetchKpis). Each recorded month is { drives, requests };
// unrecorded months are null. ---
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parseDateValue = (value) => {
  if (!value) return null;
  if (typeof value?.toDate === "function") return value.toDate();
  if (typeof value === "object" && value._seconds) {
    return new Date(value._seconds * 1000);
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getYearToDateComparison = (records, getDate) => {
  const now = new Date();
  const currentStart = new Date(now.getFullYear(), 0, 1);
  const previousStart = new Date(now.getFullYear() - 1, 0, 1);
  const previousEnd = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1);
  const currentCount = records.filter((record) => {
    const date = parseDateValue(getDate(record));
    return date >= currentStart && date < new Date(now.getTime() + 86400000);
  }).length;
  const previousCount = records.filter((record) => {
    const date = parseDateValue(getDate(record));
    return date >= previousStart && date < previousEnd;
  }).length;

  if (previousCount === 0) {
    return { direction: currentCount > 0 ? "up" : "flat", label: currentCount > 0 ? "New this year" : "No change" };
  }

  const percentage = Math.round(((currentCount - previousCount) / previousCount) * 100);
  return {
    direction: percentage > 0 ? "up" : percentage < 0 ? "down" : "flat",
    label: `${percentage > 0 ? "+" : ""}${percentage}% vs previous year`,
  };
};

// --- TREND CHART COLORS (stacked bar segments + legend/tooltip dots) ---
const TREND_COLORS = {
  drives: { solid: "#C8102E", from: "#FF233D", to: "#C8102E" }, // Donation Drives
  requests: { solid: "#F59E0B", from: "#FFB03A", to: "#F59E0B" }, // Blood Requests
  imported: { solid: "#7C3AED", from: "#A78BFA", to: "#7C3AED" }, // Past donations added by staff
};

// --- UPCOMING SCHEDULE (next donation drives + blood requests) ---
const formatScheduleDateLabel = (isoDate) => {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString("en-US", { month: "short" }).toUpperCase()} ${d.getDate()} ${d
    .toLocaleDateString("en-US", { weekday: "short" })
    .toUpperCase()}`;
};

const timeToMinutes = (t) => {
  if (!t) return 0;
  const m = String(t).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return 0;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (m[3] && m[3].toUpperCase() === "PM" && h !== 12) h += 12;
  if (m[3] && m[3].toUpperCase() === "AM" && h === 12) h = 0;
  return h * 60 + min;
};

const buildScheduleItems = (activeReq, activeDriveList) => {
  const driveItems = activeDriveList.map((d) => {
    const start = d.startTime || "";
    const end = d.endTime || "";
    return {
      id: `drive-${d.driveId || d.title}`,
      status: "upcoming",
      dateLabel: formatScheduleDateLabel(d.driveDate),
      type: "DONATION DRIVE",
      title: d.title || "Donation Drive",
      location: d.venue || d.municipality || "",
      time: [start, end].filter(Boolean).join(" - "),
      linkTo: `/system-user/drives/${d.driveId}/manage`,
      sortKey: (d.driveDate ? new Date(`${d.driveDate}T00:00:00`).getTime() : 0) + timeToMinutes(start),
    };
  });

  const requestItems = activeReq.map((r) => {
    const start = r.startTime || "";
    const end = r.endTime || "";
    return {
      id: `request-${r.requestId || r.title}`,
      status: "upcoming",
      dateLabel: formatScheduleDateLabel(r.requestDate),
      type: "BLOOD REQUEST",
      title: r.title || `${r.bloodTypeNeeded || ""} Blood Type Needed`,
      location: r.venue || r.municipality || "",
      time: [start, end].filter(Boolean).join(" - "),
      linkTo: `/system-user/requests/${r.requestId}/manage`,
      sortKey: (r.requestDate ? new Date(`${r.requestDate}T00:00:00`).getTime() : 0) + timeToMinutes(start),
    };
  });

  const merged = [...driveItems, ...requestItems]
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(0, 4);

  if (merged.length) merged[0] = { ...merged[0], status: "next" };
  return merged;
};

// --- BLOOD COLLECTION GOAL MILESTONES (fractions of the annual target) ---
const GOAL_MILESTONE_FRACTIONS = [
  { key: "quarter", label: "Quarter Goal", fraction: 0.25 },
  { key: "halfway", label: "Halfway Goal", fraction: 0.5 },
  { key: "threeQuarter", label: "Three-Quarter Goal", fraction: 0.75 },
  { key: "annual", label: "Annual Target", fraction: 1 },
];

// --- MINI SPARKLINE (decorative, upward-trending line used on two of the KPI cards) ---
const Sparkline = () => (
  <svg viewBox="0 0 100 28" className="w-full h-7" preserveAspectRatio="none">
    <path
      d="M0,24 L14,20 L28,22 L42,14 L56,16 L70,8 L84,10 L100,2"
      fill="none"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// --- KPI CARD (ripple rings + icon + value + footer, matching the pattern used on other pages) ---
const KpiCard = ({ gradient, icon: Icon, iconSrc, label, value, unit, footer, onLinkClick }) => (
  <div
    className="relative rounded-2xl overflow-hidden p-5 flex flex-col justify-between text-white min-h-[168px] shadow-sm transition-all duration-300 ease-out will-change-transform hover:scale-[1.02] hover:shadow-lg"
    style={{ background: gradient }}
  >
    <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full border border-white/10 pointer-events-none" />
    <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full border border-white/10 pointer-events-none" />

    <div className="flex items-center justify-between">
      <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
        {iconSrc ? <img src={iconSrc} alt="" className="w-4.5 h-4.5 object-contain" /> : <Icon className="w-4.5 h-4.5" />}
      </div>
      <button
        onClick={onLinkClick}
        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
      >
        <FiArrowUpRight className="w-3.5 h-3.5" />
      </button>
    </div>

    <div className="mt-3">
      <p className="text-[13px] font-semibold text-white/85">{label}</p>
      <div className="flex items-baseline gap-1.5 mt-0.5">
        <span className="text-[32px] font-black leading-none tracking-tight">{value}</span>
        {unit && <span className="text-sm font-semibold text-white/80">{unit}</span>}
      </div>
    </div>

    <div className="mt-3">{footer}</div>
  </div>
);

const KpiComparison = ({ comparison }) => (
  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/15 text-[11px] font-bold">
    {comparison.direction === "down" ? <FiArrowDown className="w-3 h-3" /> : comparison.direction === "up" ? <FiArrowUp className="w-3 h-3" /> : null}
    {comparison.label}
  </span>
);

// --- MONTHLY TREND AREA CHART — smooth filled line with a dotted texture and gridlines.
// On hover, the month's point morphs into a small Donation-Drives/Blood-Requests stacked bar
// (with a pale full-height highlight column behind it) plus a side tooltip with the breakdown. ---
const TrendChart = ({ data, height = 190 }) => {
  const W = 700, H = height, padL = 30, padR = 10, padT = 30, padB = 6;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const maxVal = 140; // fixed scale so gridlines (0/35/70/105/140) stay stable across years
  const totals = data.map((v) => (v ? v.drives + v.requests + v.imported : null));
  const lastRecordedIndex = totals.reduce((last, v, i) => (v != null ? i : last), -1);
  const [hoverIndex, setHoverIndex] = useState(null);

  // Keep the last hovered month around so the bar/tooltip can animate OUT from their last
  // position instead of vanishing, and so a move straight from one month to the next has a
  // real "from" value to glide from rather than popping to the new spot.
  const lastActiveIndex = useRef(null);
  if (hoverIndex != null) lastActiveIndex.current = hoverIndex;
  const activeIndex = hoverIndex != null ? hoverIndex : lastActiveIndex.current;
  const isActive = hoverIndex != null;

  const xFor = (i) => padL + (i / (data.length - 1)) * plotW;
  const yFor = (v) => padT + plotH - (v / maxVal) * plotH;
  const colWidth = plotW / (data.length - 1);
  const barWidth = colWidth * 0.42;
  const baseY = padT + plotH;
  const glide = { duration: 0.28, ease: [0.22, 1, 0.36, 1] }; // shared easing so every animated piece moves in sync

  const recorded = totals.map((v, i) => (v != null ? { i, v } : null)).filter(Boolean);
  const linePath = recorded
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${xFor(p.i)} ${yFor(p.v)}`)
    .join(" ");
  const areaPath = recorded.length
    ? `${linePath} L ${xFor(recorded[recorded.length - 1].i)} ${padT + plotH} L ${xFor(recorded[0].i)} ${padT + plotH} Z`
    : "";

  const activeData = activeIndex != null ? data[activeIndex] : null;
  const activeTotal = activeData ? activeData.drives + activeData.requests + activeData.imported : null;
  const flipTooltip = activeIndex != null && activeIndex > data.length * 0.7;

  // Geometry for the active bar — safe defaults (0) when nothing has ever been hovered yet.
  const cx = activeIndex != null ? xFor(activeIndex) : 0;
  const requestsH = activeData ? (activeData.requests / maxVal) * plotH : 0;
  const drivesH = activeData ? (activeData.drives / maxVal) * plotH : 0;
  const importedH = activeData ? (activeData.imported / maxVal) * plotH : 0;
  const requestsY = baseY - requestsH;
  const drivesY = requestsY - drivesH;
  const importedY = drivesY - importedH;

  return (
    <div className="relative w-full" style={{ height: `${H}px` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="trendAreaFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E11D48" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#E11D48" stopOpacity="0.02" />
          </linearGradient>
          <pattern id="trendDots" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#E11D48" fillOpacity="0.15" />
          </pattern>
          <linearGradient id="barDrivesFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={TREND_COLORS.drives.from} />
            <stop offset="100%" stopColor={TREND_COLORS.drives.to} />
          </linearGradient>
          <linearGradient id="barRequestsFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={TREND_COLORS.requests.from} />
            <stop offset="100%" stopColor={TREND_COLORS.requests.to} />
          </linearGradient>
          <linearGradient id="barImportedFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={TREND_COLORS.imported.from} />
            <stop offset="100%" stopColor={TREND_COLORS.imported.to} />
          </linearGradient>
        </defs>

        {/* Gridlines */}
        {[0, 35, 70, 105, 140].map((v) => (
          <line key={v} x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#F1F5F9" strokeWidth="1" />
        ))}

        {/* Area fill (solid gradient + dotted texture on top) */}
        {areaPath && (
          <>
            <path d={areaPath} fill="url(#trendAreaFill)" />
            <path d={areaPath} fill="url(#trendDots)" />
          </>
        )}

        {/* Line */}
        {linePath && <path d={linePath} fill="none" stroke="#E11D48" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}

        {/* Point markers for every recorded month — the hovered one fades out as the bar fades in */}
        {recorded.map((p) => (
          <motion.circle
            key={p.i}
            cx={xFor(p.i)}
            cy={yFor(p.v)}
            r="3.5"
            fill="white"
            stroke="#E11D48"
            strokeWidth="2"
            animate={{ opacity: p.i === hoverIndex ? 0 : 1 }}
            transition={{ duration: 0.16 }}
          />
        ))}

        {/* Hovered month — pale full-height highlight column that slides + resizes smoothly behind
            a small Donation Drives / Blood Requests stacked bar, top aligned with the line so the
            trend reads continuously. Stays mounted (faded to 0) after the mouse leaves so the next
            hover glides in from wherever it already is, instead of popping. */}
        {activeData && (
          <>
            <motion.rect
              animate={{ x: cx - colWidth * 0.42, width: colWidth * 0.84, opacity: isActive ? 1 : 0 }}
              transition={glide}
              y={padT}
              height={plotH}
              rx="6"
              fill="#E11D48"
              fillOpacity="0.06"
            />
            <motion.rect
              animate={{ x: cx - barWidth / 2, y: drivesY, width: barWidth, height: Math.max(drivesH, 0), opacity: isActive ? 1 : 0 }}
              transition={glide}
              rx="3"
              fill="url(#barDrivesFill)"
            />
            <motion.rect
              animate={{ x: cx - barWidth / 2, y: requestsY, width: barWidth, height: Math.max(requestsH, 0), opacity: isActive ? 1 : 0 }}
              transition={glide}
              rx="3"
              fill="url(#barRequestsFill)"
            />
            <motion.rect
              animate={{ x: cx - barWidth / 2, y: importedY, width: barWidth, height: Math.max(importedH, 0), opacity: isActive ? 1 : 0 }}
              transition={glide}
              rx="3"
              fill="url(#barImportedFill)"
            />
            {drivesH > 14 && (
              <motion.text
                animate={{ x: cx, y: drivesY + drivesH / 2 + 4, opacity: isActive ? 1 : 0 }}
                transition={glide}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="white"
              >
                {activeData.drives}
              </motion.text>
            )}
            {requestsH > 14 && (
              <motion.text
                animate={{ x: cx, y: requestsY + requestsH / 2 + 4, opacity: isActive ? 1 : 0 }}
                transition={glide}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="white"
              >
                {activeData.requests}
              </motion.text>
            )}
            {importedH > 14 && (
              <motion.text
                animate={{ x: cx, y: importedY + importedH / 2 + 4, opacity: isActive ? 1 : 0 }}
                transition={glide}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="white"
              >
                {activeData.imported}
              </motion.text>
            )}
            <motion.circle
              animate={{ cx, cy: importedY, opacity: isActive ? 1 : 0 }}
              transition={glide}
              r="4"
              fill="white"
              stroke="#E11D48"
              strokeWidth="2.5"
            />
          </>
        )}

        {/* Invisible hit-test columns for hover, one per month with recorded data */}
        {totals.map((v, i) =>
          v != null ? (
            <rect
              key={`hit-${i}`}
              x={Math.max(padL, xFor(i) - colWidth / 2)}
              y={padT}
              width={colWidth}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIndex(i)}
              onMouseLeave={() => setHoverIndex((cur) => (cur === i ? null : cur))}
              style={{ cursor: "pointer" }}
            />
          ) : null
        )}

        {/* Month labels */}
        {MONTH_LABELS.map((m, i) => (
          <text
            key={m}
            x={xFor(i)}
            y={H - 2}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill={i <= lastRecordedIndex ? (hoverIndex === i ? "#C8102E" : "#64748B") : "#CBD5E1"}
          >
            {m}
          </text>
        ))}
      </svg>

      {/* Hover tooltip — white card beside the bar with month, total, and the category breakdown.
          Stays mounted after the pointer leaves (opacity animates to 0) so re-hovering a new month
          glides the card over rather than fading it out and back in from scratch. */}
      {activeData && (
        <motion.div
          animate={{
            opacity: isActive ? 1 : 0,
            y: isActive ? 0 : 4,
            scale: isActive ? 1 : 0.98,
            ...(flipTooltip
              ? { right: `${100 - ((cx - barWidth / 2 - 18) / W) * 100}%`, left: "auto" }
              : { left: `${((cx + barWidth / 2 + 18) / W) * 100}%`, right: "auto" }),
            top: `${(yFor(activeTotal) / H) * 100}%`,
          }}
          transition={glide}
          className="absolute z-10 pointer-events-none bg-white rounded-2xl shadow-xl border border-slate-100 px-4 py-3.5 w-[190px]"
          style={{ transform: "translateY(-8%)" }}
        >
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">
            {MONTH_LABELS[activeIndex]}
          </p>
          <p className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-black text-slate-800 leading-none">{activeTotal}</span>
            <span className="text-[11px] font-semibold text-slate-400">units total</span>
          </p>
          <div className="mt-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: TREND_COLORS.drives.solid }} />
                Donation Drives
              </span>
              <span className="text-xs font-black text-slate-800">{activeData.drives}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: TREND_COLORS.requests.solid }} />
                Blood Requests
              </span>
              <span className="text-xs font-black text-slate-800">{activeData.requests}</span>
            </div>
            {activeData.imported > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: TREND_COLORS.imported.solid }} />
                  Past donations
                </span>
                <span className="text-xs font-black text-slate-800">{activeData.imported}</span>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

// --- UPCOMING SCHEDULE CARD ---
const UpcomingScheduleCard = ({ items, onViewAll, onItemClick }) => (
  <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 h-full flex flex-col">
    <h3 className="text-base font-black text-slate-800 tracking-tight">Upcoming Schedule</h3>
    <p className="text-xs text-slate-400 font-medium mt-0.5">What's coming next</p>

    <div className="mt-4 flex-1 min-h-0 overflow-hidden">
      {items.length === 0 && (
        <p className="text-xs text-slate-400 font-medium py-4">No upcoming drives or requests scheduled.</p>
      )}
      {items.map((item, idx) => {
        const isNext = item.status === "next";
        return (
          <div key={item.id} className="relative pl-5 pb-1 last:pb-0">
            {idx !== items.length - 1 && (
              <span className="absolute left-[3px] top-3 bottom-0 w-px bg-slate-100" />
            )}
            <span
              className={`absolute left-0 top-1.5 w-2 h-2 rounded-full ${isNext ? "bg-[#C8102E]" : "bg-slate-300"}`}
            />
            <button
              onClick={() => onItemClick(item)}
              className={`w-full text-left rounded-xl p-3 transition-colors cursor-pointer hover:bg-slate-50 ${isNext ? "bg-red-50/60 hover:bg-red-50" : ""}`}
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                {isNext && (
                  <span className="px-1.5 py-0.5 rounded-md bg-[#C8102E] text-white text-[9px] font-black uppercase tracking-wide">
                    Next
                  </span>
                )}
                <span className={`text-[10px] font-black uppercase tracking-wide ${isNext ? "text-[#C8102E]" : "text-slate-400"}`}>
                  {item.dateLabel}
                </span>
              </div>
              <p className={`text-[10px] font-bold uppercase tracking-wide mt-1.5 ${isNext ? "text-[#C8102E]" : "text-slate-400"}`}>
                {item.type}
              </p>
              <p className="text-sm font-black text-slate-800 mt-0.5">{item.title}</p>
              <p className="flex items-center gap-1 text-[11px] text-slate-400 font-medium mt-1">
                <FiMapPin className="w-3 h-3 shrink-0" /> {item.location} · {item.time}
              </p>
            </button>
          </div>
        );
      })}
    </div>

    <div className="pt-3 mt-1 border-t border-slate-100 shrink-0">
      <button
        onClick={onViewAll}
        className="w-full text-right text-xs font-bold text-[#C8102E] hover:text-[#870013] transition-colors cursor-pointer flex items-center justify-end gap-1"
      >
        View All <FiArrowUpRight className="w-3 h-3" />
      </button>
    </div>
  </div>
);

// --- BLOOD COLLECTION PROGRESS CARD (circular ring + horizontal milestone timeline) ---
const BloodCollectionProgress = ({ collected, goal }) => {
  const percent = Math.min(100, Math.round((collected / goal) * 100));
  const radius = 46, circumference = 2 * Math.PI * radius;
  const dash = circumference * (percent / 100);
  const remaining = Math.max(0, goal - collected);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5">
      <h3 className="text-base font-black text-slate-800 tracking-tight">Blood Collection Progress</h3>
      <p className="text-xs text-slate-400 font-medium mt-0.5">Track our progress toward the annual blood collection goal.</p>

      <div className="flex flex-col lg:flex-row items-center gap-10 mt-7">
        {/* Ring */}
        <div className="relative w-40 h-40 shrink-0">
          <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
            <circle cx="55" cy="55" r={radius} fill="none" stroke="#FEE2E2" strokeWidth="10" />
            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke="#C8102E"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-black text-slate-800">{percent}%</span>
          </div>
        </div>

        {/* Milestone timeline */}
        <div className="flex-1 min-w-0 w-full">
          <div className="flex items-center justify-end gap-4 mb-7 flex-wrap">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <span className="w-2 h-2 rounded-full bg-[#C8102E]" /> Completed
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <span className="w-2 h-2 rounded-full bg-rose-300" /> In Progress
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <span className="w-2 h-2 rounded-full bg-slate-300" /> Upcoming
            </span>
          </div>

          <div className="relative flex items-start justify-between">
            <div className="absolute left-0 right-0 top-[9px] h-0.5 bg-slate-100" />
            {(() => {
              const doneCount = GOAL_MILESTONE_FRACTIONS.filter((m) => collected >= m.fraction * goal).length;
              const currentIdx = doneCount < GOAL_MILESTONE_FRACTIONS.length ? doneCount : -1;
              const total = GOAL_MILESTONE_FRACTIONS.length;
              const fillIndex = currentIdx >= 0 ? currentIdx : total - 1;
              const fillPct = ((fillIndex + 0.5) / total) * 100;
              return (
                <div
                  className="absolute left-0 top-[9px] h-0.5 bg-[#C8102E] transition-all duration-500"
                  style={{ width: `${fillPct}%` }}
                />
              );
            })()}
            {GOAL_MILESTONE_FRACTIONS.map((m, idx) => {
              const target = m.fraction * goal;
              const isDone = collected >= target;
              const prevTarget = GOAL_MILESTONE_FRACTIONS[idx - 1]?.fraction * goal || 0;
              const isCurrent = !isDone && collected >= prevTarget;
              return (
                <div key={m.key} className="relative z-10 flex flex-col items-center gap-2 flex-1 text-center">
                  {isDone ? (
                    <span className="w-5 h-5 rounded-full bg-[#C8102E] flex items-center justify-center shadow-sm">
                      <FiCheck className="w-3 h-3 text-white stroke-[3]" />
                    </span>
                  ) : isCurrent ? (
                    <span className="w-5 h-5 rounded-full bg-rose-100 flex items-center justify-center">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C8102E]" />
                    </span>
                  ) : (
                    <span className="w-4 h-4 rounded-full border-2 border-slate-200 bg-white flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                    </span>
                  )}
                  <div>
                    <p
                      className={`text-xs font-black ${
                        isDone ? "text-[#C8102E]" : isCurrent ? "text-slate-800" : "text-slate-300"
                      }`}
                    >
                      {Math.round(target).toLocaleString()} units
                    </p>
                    <p
                      className={`text-[10px] font-semibold ${
                        isDone ? "text-[#C8102E]" : isCurrent ? "text-slate-600" : "text-slate-300"
                      }`}
                    >
                      {m.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-7 pt-5 border-t border-slate-100 flex-wrap gap-2">
        <div>
          <p className="text-sm font-black text-slate-800">
            {collected.toLocaleString()} / {goal.toLocaleString()} units
          </p>
          <p className="text-xs font-semibold text-[#C8102E] mt-0.5">{remaining.toLocaleString()} units remaining</p>
        </div>
        <span className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
          <FiClock className="w-3 h-3" /> Updated today
        </span>
      </div>
    </div>
  );
};

// --- GOAL CONFIGURATION CARD (population + target rate → calculated annual goal) ---
const GoalConfigurationCard = ({ population, setPopulation, targetRate, calculatedGoal, onSave, dirty }) => (
  <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 h-full flex flex-col">
    <h3 className="text-base font-black text-slate-800 tracking-tight">Goal Configuration</h3>
    <p className="text-xs text-slate-400 font-medium mt-0.5">Set the annual collection target based on population.</p>

    <div className="mt-2.5 space-y-2.5 flex-1">
      <div className="space-y-1">
        <label className="text-[11px] font-bold text-slate-600">Total Population</label>
        <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#C8102E]/10 focus-within:border-[#C8102E]">
          <input
            type="number"
            min="0"
            value={population}
            onChange={(e) => setPopulation(e.target.value)}
            className="flex-1 min-w-0 px-3.5 py-1.5 text-sm placeholder:text-slate-400 focus:outline-none"
          />
          <span className="px-2.5 py-1.5 text-[11px] text-slate-400 font-semibold bg-slate-50 border-l border-slate-200">people</span>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-bold text-slate-600">Target Rate</label>
        <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
          <span className="flex-1 px-3.5 py-1.5 text-sm text-slate-500 font-semibold">{targetRate}%</span>
          <span className="px-2.5 py-1.5 text-[10px] text-slate-400 font-bold bg-slate-100 border-l border-slate-200">Fixed</span>
        </div>
      </div>

      <div className="rounded-xl bg-red-50/70 border border-red-100 p-2.5">
        <p className="text-[11px] font-semibold text-[#C8102E]">Calculated Annual Goal</p>
        <p className="text-lg font-black text-[#C8102E] mt-0.5">{calculatedGoal.toLocaleString()} units</p>
      </div>
    </div>

    <button
      onClick={onSave}
      disabled={!dirty}
      className={`w-full mt-2.5 py-2 rounded-xl text-sm font-bold transition-all ${
        dirty ? "text-white cursor-pointer hover:opacity-95 shadow-sm" : "bg-slate-100 text-slate-400 cursor-not-allowed"
      }`}
      style={dirty ? { background: RED_GRADIENT } : undefined}
    >
      Save Goal
    </button>
  </div>
);

// --- TIME-OF-DAY GREETING (based on current hour in the Philippines, not the visitor's local clock) ---
const getGreeting = () => {
  const phHour = parseInt(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" }).format(new Date()),
    10
  );
  if (phHour < 12) return "Good morning";
  if (phHour < 18) return "Good afternoon";
  return "Good evening";
};

export default function Dashboard() {
  const navigate = useNavigate();

  // --- CREATE BLOOD REQUEST MODAL + TOASTS ---
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const pushToast = (variant, title, message, icon) => {
    const toastId = Date.now();
    setToasts((prev) => [...prev, { id: toastId, variant, title, message, icon }]);
    setTimeout(() => dismissToast(toastId), 4000);
  };
  const handleCreateRequest = (newRequest) => {
    setIsCreateModalOpen(false);
    pushToast(
      "success",
      "Blood Request Created",
      `${newRequest.bloodType} blood request "${newRequest.title}" has been published.`,
      "check"
    );
    navigate("/system-user/requests");
  };
  const { profile, logout } = useAuth();
  const adminName = profile?.profile?.fullName || profile?.fullName || "PHO Admin";
  const adminUser = { name: adminName };
  const [searchQuery, setSearchQuery] = useState("");

  // --- KPI VALUES (Total Verified Donors / Active Blood Requests / Active Donation Drives / Verified Donations) ---
  const [verifiedDonors, setVerifiedDonors] = useState(0);
  const [activeRequests, setActiveRequests] = useState(0);
  const [urgentRequests, setUrgentRequests] = useState(0);
  const [activeDrives, setActiveDrives] = useState(0);
  const [ongoingDrives, setOngoingDrives] = useState(0);
  const [processingDrives, setProcessingDrives] = useState(0);
  const [verifiedDonations, setVerifiedDonations] = useState(0);
  const [donationComparison, setDonationComparison] = useState({ direction: "flat", label: "Comparing periods..." });
  const [attentionItems, setAttentionItems] = useState([]);
  const [scheduleItems, setScheduleItems] = useState([]);
  const [bloodStock, setBloodStock] = useState(
    BLOOD_TYPES.map((t) => buildStockRow(t, 0))
  );

  // --- Monthly trend chart state ---
  const [trendYear, setTrendYear] = useState(() => new Date().getFullYear());
  const [trendDataMap, setTrendDataMap] = useState({});
  const [availableYears, setAvailableYears] = useState([]);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const trendData = trendDataMap[trendYear] || [];
  const trendRecorded = trendData.filter((v) => v != null);
  const trendTotal = trendRecorded.reduce((sum, v) => sum + v.drives + v.requests + v.imported, 0);
  const trendPeak = trendRecorded.length ? Math.max(...trendRecorded.map((v) => v.drives + v.requests + v.imported)) : 0;
  const trendPeakIndex =
    trendData.findIndex((v) => v != null && v.drives + v.requests + v.imported === trendPeak);
  const trendPeakMonth = trendPeakIndex >= 0 ? MONTH_LABELS[trendPeakIndex] : "—";
  const trendAvg = trendRecorded.length ? Math.round(trendTotal / trendRecorded.length) : 0;

  // Groups verified donation records into { [year]: [12 months of { drives, requests, imported } | null] }
  // so the trend chart can plot Donation Drives, Blood Requests and Past donations per month.
  const buildTrendData = (verifiedRecords) => {
    const map = {};
    verifiedRecords.forEach((rec) => {
      const dateStr = rec.donationDate;
      if (!dateStr) return;
      const [yearStr, monthStr] = dateStr.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr);
      if (!year || !month || month < 1 || month > 12) return;

      if (!map[year]) map[year] = Array(12).fill(null);
      const idx = month - 1;
      const current = map[year][idx] || { drives: 0, requests: 0, imported: 0 };
      if (rec.donationType === "drive") current.drives += 1;
      else if (rec.donationType === "request") current.requests += 1;
      else if (rec.donationType === "imported") current.imported += 1;
      map[year][idx] = current;
    });

    setTrendDataMap(map);
    setAvailableYears(Object.keys(map).map(Number).sort((a, b) => b - a));
  };

  // Keep the selected trend year valid once real data loads (fall back to the latest available year).
  useEffect(() => {
    if (availableYears.length && !availableYears.includes(trendYear)) {
      setTrendYear(availableYears[0]);
    }
  }, [availableYears, trendYear]);

  useEffect(() => {
    let cancelled = false;

    const fetchKpis = async () => {
      try {
        const [donorsRes, requestsRes, drivesRes, pendingDonorsRes] = await Promise.all([
          api.get("/donor-applications?status=verified"),
          api.get("/blood-requests"),
          api.get("/donation-drives"),
          api.get("/donor-applications?status=pending"),
        ]);

        const donors = donorsRes.data?.data || [];
        const requests = requestsRes.data?.data || [];
        const drives = drivesRes.data?.data || [];
        const pendingDonors = pendingDonorsRes.data?.data || [];

        if (cancelled) return;

        setVerifiedDonors(donors.length);

        const activeReq = requests.filter((r) => ["upcoming", "ongoing", "rescheduled"].includes(r.status));
        setActiveRequests(activeReq.length);
        setUrgentRequests(activeReq.filter((r) => r.urgencyLevel === "high").length);

        const activeDriveList = drives.filter((d) => ACTIVE_DRIVE_STATUSES.includes(d.status));
        setActiveDrives(activeDriveList.length);
        setOngoingDrives(activeDriveList.filter((d) => d.status === "ongoing").length);
        setProcessingDrives(activeDriveList.filter((d) => d.status === "processing").length);

        // One request for all donation records (was one per drive and request).
        const recordsRes = await api.get("/donation-records");
        const verifiedRecords = (recordsRes.data?.data || []).filter((rec) => rec.bloodStatus === "verified");
        const currentYear = new Date().getFullYear();
        const totalVerified = verifiedRecords.filter((record) => {
          const date = parseDateValue(record.donationDate);
          return date && date.getFullYear() === currentYear;
        }).length;

        if (!cancelled) {
          setVerifiedDonations(totalVerified);
          setDonationComparison(getYearToDateComparison(verifiedRecords, (record) => record.donationDate));
          buildTrendData(verifiedRecords);

          // Blood Collection Overview — verified donations for the current month,
          // grouped by the donor's blood type.
          const bloodTypeByUid = {};
          donors.forEach((app) => {
            if (app.uid) bloodTypeByUid[app.uid] = app.donor?.bloodType || null;
          });

          const nowStock = new Date();
          const stockYear = nowStock.getFullYear();
          const stockMonth = nowStock.getMonth() + 1;
          const counts = Object.fromEntries(BLOOD_TYPES.map((t) => [t, 0]));
          verifiedRecords.forEach((rec) => {
            const [y, m] = String(rec.donationDate || "").split("-");
            if (Number(y) !== stockYear || Number(m) !== stockMonth) return;
            const bt = bloodTypeByUid[rec.donorUid];
            if (bt && counts[bt] !== undefined) counts[bt] += 1;
          });

          setBloodStock(BLOOD_TYPES.map((t) => buildStockRow(t, counts[t])));

          setScheduleItems(buildScheduleItems(activeReq, activeDriveList));
          setAttentionItems(
            pendingDonors
              .map(toAttentionItem)
              .sort((a, b) => b.sortTime - a.sortTime)
          );
        }
      } catch (error) {
        console.error("Failed to load dashboard KPIs:", error.response?.data || error);
      }
    };

    fetchKpis();

    return () => {
      cancelled = true;
    };
  }, []);

  const normalRequests = Math.max(0, activeRequests - urgentRequests);
  const upcomingDrives = Math.max(0, activeDrives - ongoingDrives - processingDrives);

  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const timeLabel = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  const lowStockCount = bloodStock.filter((b) => b.status === "low").length;

  // --- Blood collection progress (annual) ---
  // Collected = verified donation units recorded this calendar year, so the progress
  // ring/timeline correctly compare against the annual Goal Configuration target.
  const currentYear = new Date().getFullYear();
  const currentYearData = (trendDataMap[currentYear] || []).filter(Boolean);
  const collectedUnits = currentYearData.reduce((sum, v) => sum + v.drives + v.requests + v.imported, 0);

  // --- Goal configuration state ---
  const TARGET_RATE = 1; // fixed %, per the "Fixed" badge in the reference
  const [savedPopulation, setSavedPopulation] = useState(226500);
  const [population, setPopulation] = useState(226500);
  const calculatedGoal = Math.round((Number(population) || 0) * (TARGET_RATE / 100));
  const savedGoal = Math.round(savedPopulation * (TARGET_RATE / 100));
  const isGoalDirty = Number(population) !== savedPopulation;
  const handleSaveGoal = () => setSavedPopulation(Number(population) || 0);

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
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{getGreeting()}, {adminName}.</h1>
          <p className="text-slate-400 text-sm mt-1 font-medium">
            Here's what's happening across your blood donation operations.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 whitespace-nowrap">
            <FiCalendar className="w-3.5 h-3.5 text-[#C8102E]" />
            {dateLabel} · {timeLabel}
          </span>

          <div className="relative hidden md:block">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 text-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search anything..."
              className="pl-9 pr-4 py-2 w-56 rounded-full border border-slate-200 text-sm placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium"
            />
          </div>

          <NotificationBell onViewAll={() => navigate("/system-user/notifications")} />

          <ProfileMenu
            adminUser={adminUser}
            role="System User"
            onAccountSettings={() => navigate("/system-user/settings")}
            onSignOut={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              logout();
              navigate("/login");
            }}
          />
        </div>
      </div>

      {/* SECTION LABEL */}
      <div>
        <h2 className="text-sm font-black text-slate-800 uppercase tracking-wide inline-block relative pb-1.5">
          Overview
          <span className="absolute left-0 -bottom-0.5 w-6 h-[3px] rounded-full bg-[#C8102E]" />
        </h2>
      </div>

      {/* TOP ROW: KPI CARDS + BLOOD STOCK (left column) + Needs Your Attention (right sidebar, full height) */}
      <div className="flex flex-col xl:flex-row gap-5 items-stretch">
        <div className="flex-1 min-w-0 w-full flex flex-col gap-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          gradient={GRADIENT_DONORS}
          icon={FiUsers}
          label="Total Verified Donors"
          value={verifiedDonors}
          onLinkClick={() => navigate("/system-user/donors", { state: { initialTab: "approved" } })}
          footer={
            <div className="space-y-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-white/15 text-[11px] font-bold w-fit">
                All time
              </span>
              <Sparkline />
            </div>
          }
        />

        <KpiCard
          gradient={GRADIENT_REQUESTS}
          iconSrc={ActiveBloodRequestsIconImg}
          label="Active Blood Requests"
          value={activeRequests}
          onLinkClick={() => navigate("/system-user/requests")}
          footer={
            <div className="space-y-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-white/15 text-[11px] font-bold w-fit">
                {urgentRequests} Urgent requests
              </span>
              <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                <div className="h-full rounded-full bg-white" style={{ width: `${activeRequests ? (urgentRequests / activeRequests) * 100 : 0}%` }} />
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-white/85">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-white" /> {urgentRequests} urgent</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-white/50" /> {normalRequests} normal</span>
              </div>
            </div>
          }
        />

        <KpiCard
          gradient={GRADIENT_DRIVES}
          icon={FiCalendar}
          label="Active Donation Drives"
          value={activeDrives}
          onLinkClick={() => navigate("/system-user/drives")}
          footer={
            <div className="space-y-2">
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-white/15 text-[11px] font-bold w-fit">
                {ongoingDrives} Ongoing active drives
              </span>
              <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                <div className="h-full rounded-full bg-white" style={{ width: `${activeDrives ? (ongoingDrives / activeDrives) * 100 : 0}%` }} />
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-white/85">
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-white/50" /> {upcomingDrives} Upcoming</span>
                <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-white" /> {ongoingDrives} Ongoing</span>
              </div>
            </div>
          }
        />

        <KpiCard
          gradient={GRADIENT_DONATIONS}
          iconSrc={CheckWhiteIconImg}
          label="Verified Donations"
          value={verifiedDonations}
          unit="units"
          onLinkClick={() => navigate("/system-user/analytics")}
          footer={
            <div className="space-y-2">
              <KpiComparison comparison={donationComparison} />
              <Sparkline />
            </div>
          }
        />
        </div>

        {/* BLOOD COLLECTION OVERVIEW */}
        <div className="w-full bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-800 tracking-tight">Blood Collection Overview</h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Successfully verified donations this month by blood type
              </p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              style={{ background: RED_GRADIENT, borderRadius: "100px" }}
              className="px-4 py-2 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <FiPlus className="w-3.5 h-3.5" /> Create Blood Request
            </button>
          </div>

          {lowStockCount > 0 && (
            <span className="inline-flex items-center gap-1.5 mt-3 px-2.5 py-1 rounded-full bg-amber-50 text-amber-600 text-[11px] font-bold border border-amber-100">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              {lowStockCount} blood types with low stock
            </span>
          )}

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 mt-5">
            {bloodStock.map((b) => {
              const cfg = STOCK_STATUS[b.status];
              // Body bounds copied from BloodBag.svg's own body path
              // (M98 50H62 ... V124 ... V66 ...): x 46-114, y 50-140.
              const bodyX = 46, bodyY = 50, bodyW = 68, bodyH = 90;
              const fillH = bodyH * (b.level / 100);
              const fillY = bodyY + bodyH - fillH;
              return (
                <div key={b.type} className="group relative flex flex-col items-center gap-2">
                  {/* Hover tooltip showing this blood type's available units */}
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none z-20 whitespace-nowrap">
                    <div className="bg-white rounded-2xl shadow-lg border border-slate-100 px-3 py-2">
                      <p className="text-sm font-black text-slate-800 leading-tight">{b.units} units</p>
                      <p className="text-[10px] text-slate-400 font-medium">Verified units this month</p>
                    </div>
                    <div className="w-3 h-3 bg-white border-r border-b border-slate-100 rotate-45 mx-auto -mt-1.5" />
                  </div>

                  <div className="relative w-28 h-[150px] shrink-0 transition-all duration-300 ease-out will-change-transform group-hover:scale-[1.06]">
                    {/* Base artwork — the actual Figma-exported bag outline */}
                    <img src={BloodBagIcon} alt="" className="absolute inset-0 w-full h-full object-contain" />

                    {/* Dynamic liquid fill, clipped to the bag's real body shape so it lines up exactly */}
                    <svg viewBox="0 0 160 214" className="absolute inset-0 w-full h-full pointer-events-none">
                      <defs>
                        <linearGradient id={`blood-gradient-${b.type}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#C4243D" />
                          <stop offset="55%" stopColor="#B0001A" />
                          <stop offset="100%" stopColor="#960015" />
                        </linearGradient>
                        <clipPath id={`bag-body-clip-${b.type}`}>
                          <path d="M98 50H62C53.1634 50 46 57.1634 46 66V124C46 132.837 53.1634 140 62 140H98C106.837 140 114 132.837 114 124V66C114 57.1634 106.837 50 98 50Z" />
                        </clipPath>
                      </defs>
                      <rect
                        x={bodyX}
                        y={fillY}
                        width={bodyW}
                        height={fillH}
                        fill={`url(#blood-gradient-${b.type})`}
                        clipPath={`url(#bag-body-clip-${b.type})`}
                      />
                      <text
                        x={bodyX + bodyW / 2}
                        y={bodyY + bodyH / 2 + 4}
                        textAnchor="middle"
                        fontSize="17"
                        fontWeight="800"
                        fill={b.level > 45 ? "white" : "#334155"}
                      >
                        {b.type}
                      </text>
                    </svg>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${cfg.bg} ${cfg.label}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                    {b.status === "normal" ? "Normal" : b.status === "low" ? "Low" : "High"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        </div>

        {/* NEEDS YOUR ATTENTION */}
        <div className="w-full xl:w-[320px] shrink-0 relative">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 flex flex-col h-full min-h-0 overflow-hidden xl:absolute xl:inset-0">
          <div className="flex items-center justify-between shrink-0">
            <h3 className="text-sm font-black text-slate-800 tracking-tight">Needs Your Attention</h3>
            <span className="w-5 h-5 rounded-full bg-red-50 text-[#C8102E] text-[11px] font-black flex items-center justify-center">
              {attentionItems.length}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden flex flex-col divide-y divide-slate-50">
            {attentionItems.length === 0 && (
              <div className="py-6 text-center">
                <p className="text-xs text-slate-400 font-medium">No pending donor applications to review.</p>
              </div>
            )}
            {attentionItems.slice(0, 8).map((item) => (
              <div key={item.id} className="flex items-center gap-2.5 px-0.5 flex-1 min-h-0">
                <div
                  className="w-8 h-8 rounded-full text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm"
                  style={{ background: RED_GRADIENT }}
                >
                  {item.initial}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-700 truncate">{item.name}</p>
                  {(item.date || item.time) && (
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">{[item.date, item.time].filter(Boolean).join(" · ")}</p>
                  )}
                </div>
                <button
                  onClick={() => navigate("/system-user/donors", { state: { initialTab: "pending", reviewDonorName: item.name } })}
                  className="text-[11px] font-bold text-[#C8102E] hover:text-[#870013] flex items-center gap-0.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Review <FiArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 shrink-0">
            <button
              onClick={() => navigate("/system-user/donors", { state: { initialTab: "pending" } })}
              className="w-full text-right text-xs font-bold text-[#C8102E] hover:text-[#870013] transition-colors cursor-pointer flex items-center justify-end gap-1"
            >
              View All <FiArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          </div>
        </div>
      </div>

      {/* SECOND ROW: Monthly Trend + Upcoming Schedule */}
      <div className="flex flex-col xl:flex-row gap-5 items-stretch">
        {/* MONTHLY BLOOD DONATION TREND */}
        <div className="flex-1 min-w-0 w-full bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-7">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Monthly blood donation trend</h3>
              <p className="text-sm text-slate-400 font-medium mt-1">Verified donations performance analysis</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3.5">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full" style={{ background: TREND_COLORS.drives.solid }} />
                  Donation Drives
                </span>
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full" style={{ background: TREND_COLORS.requests.solid }} />
                  Blood Requests
                </span>
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full" style={{ background: TREND_COLORS.imported.solid }} />
                  Past donations
                </span>
              </div>

              <div className="relative">
                <button
                  onClick={() => setIsYearDropdownOpen((o) => !o)}
                  className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  <FiCalendar className="w-4 h-4 text-slate-400" />
                  {trendYear}
                  <FiChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isYearDropdownOpen ? "rotate-180" : ""}`} />
                </button>

              <AnimatePresence>
                {isYearDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setIsYearDropdownOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute right-0 mt-2 w-32 bg-white border border-slate-100 rounded-xl shadow-lg p-1.5 z-40"
                    >
                      {availableYears.map((y) => (
                        <button
                          key={y}
                          onClick={() => {
                            setTrendYear(y);
                            setIsYearDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-bold text-left cursor-pointer transition-colors ${
                            trendYear === y ? "text-[#C8102E] bg-red-50/60" : "text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {y}
                          {trendYear === y && <FiCheck className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
              </div>
            </div>
          </div>

          <div className="flex items-baseline gap-3 mt-5 flex-wrap">
            <span className="text-4xl font-black text-slate-800">{trendTotal}</span>
            <span className="text-base font-semibold text-slate-400">units</span>
            <span className="w-px h-5 bg-slate-200" />
            <span className="text-base font-semibold text-slate-500">
              Peak <span className="text-[#C8102E] font-bold">{trendPeakMonth} · {trendPeak}</span>
            </span>
            <span className="w-px h-5 bg-slate-200" />
            <span className="text-base font-semibold text-slate-500">
              Avg <span className="text-slate-800 font-bold">{trendAvg}/mo</span>
            </span>
          </div>

          <div className="mt-4">
            <TrendChart data={trendData} height={260} />
          </div>

          <p className="text-xs text-slate-400 font-medium mt-2">
            {trendRecorded.length
              ? <>Showing actuals through {MONTH_LABELS[trendData.filter((v) => v != null).length - 1]} · remaining months have no recorded data · hover a month for details</>
              : "No verified donation data recorded yet."}
          </p>
        </div>

        {/* UPCOMING SCHEDULE */}
        <div className="w-full xl:w-[320px] shrink-0 relative">
          <div className="h-full xl:absolute xl:inset-0">
            <UpcomingScheduleCard
              items={scheduleItems}
              onViewAll={() => navigate("/system-user/drives")}
              onItemClick={(item) => navigate(item.linkTo, { state: { schedule: item } })}
            />
          </div>
        </div>
      </div>

      {/* THIRD ROW: Blood Collection Progress + Goal Configuration */}
      <div className="flex flex-col xl:flex-row gap-5 items-stretch -mt-3">
        <div className="flex-1 min-w-0 w-full">
          <BloodCollectionProgress collected={collectedUnits} goal={savedGoal} />
        </div>
        <div className="w-full xl:w-[320px] shrink-0">
          <GoalConfigurationCard
            population={population}
            setPopulation={setPopulation}
            targetRate={TARGET_RATE}
            calculatedGoal={calculatedGoal}
            onSave={handleSaveGoal}
            dirty={isGoalDirty}
          />
        </div>
      </div>

      {/* --- CREATE BLOOD REQUEST MODAL --- */}
      <CreateBloodRequestModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateRequest}
      />

      {/* --- TOAST NOTIFICATIONS (bottom-right stack) --- */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </motion.div>
  );
}