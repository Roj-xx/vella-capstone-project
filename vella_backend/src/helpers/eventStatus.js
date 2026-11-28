// Pure event-status rules (no database). Times are Asia/Manila (UTC+8, no DST).
const { DRIVE_STATUS } = require("../constants/enums");

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// "09:30 AM" -> "09:30:00"; null when missing or malformed.
const to24h = (time) => {
    const m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i.exec(String(time ?? ""));
    if (!m) return null;
    let h = Number(m[1]) % 12;
    if (m[3].toUpperCase() === "PM") h += 12;
    return `${String(h).padStart(2, "0")}:${m[2]}:00`;
};

// Start/end instants of an event; Invalid Date when `date` is bad.
const parseEventWindow = (date, startTime, endTime) => {
    const start = new Date(`${date}T${to24h(startTime) || "00:00:00"}+08:00`);
    const endClock = to24h(endTime);
    let end = new Date(`${date}T${endClock || "23:59:59"}+08:00`);
    if (end <= start) end = new Date(end.getTime() + DAY_MS); // overnight
    return { start, end };
};

const AUTO = [DRIVE_STATUS.UPCOMING, DRIVE_STATUS.RESCHEDULED, DRIVE_STATUS.ONGOING];

const computeEffectiveStatus = (event, now = new Date()) => {
    const status = event?.status;
    if (!AUTO.includes(status)) return status;
    const { start, end } = parseEventWindow(event.date, event.startTime, event.endTime);
    if (isNaN(start) || isNaN(end)) return status;
    if (now >= end) return DRIVE_STATUS.PROCESSING;
    if (now >= start) return DRIVE_STATUS.ONGOING;
    return status;
};

// True when the event window has already ended (invalid dates are not "past").
const isWindowPast = (date, startTime, endTime, now = new Date()) => {
    const { end } = parseEventWindow(date, startTime, endTime);
    return !isNaN(end) && end <= now;
};

const todayManila = (now = new Date()) =>
    new Date(now.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);

module.exports = { computeEffectiveStatus, parseEventWindow, isWindowPast, todayManila };
