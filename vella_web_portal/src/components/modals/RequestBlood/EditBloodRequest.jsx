import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { todayManila } from "../../../lib/formatDate";
import { FiX, FiChevronDown, FiCheck } from "react-icons/fi";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";
// --- Blood type card gradients (exact stops from Figma) ---
const CARD_GRADIENT = "linear-gradient(135deg, #FFFFFF 0%, #FFF8F9 50%, #FDEDEE 100%)"; // unselected + selected card fill
const ACCENT_GRADIENT = "linear-gradient(135deg, #600000 0%, #BD001B 51%, #C80017 100%)"; // selected border + checkmark badge

const MUNICIPALITIES = ["Boac", "Mogpog", "Sta. Cruz", "Gasan", "Buenavista", "Torrijos"];
const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const FIELD_CLASS =
  "w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium text-slate-800";

const FIELD_ERROR_CLASS = "border-red-400 ring-1 ring-red-200";

const MONTH_MAP = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };

// The request objects this modal is fed (see INITIAL_REQUESTS in RequestBlood.jsx) store
// location/date/time as combined display strings, not the separate fields this form edits —
// these parsers translate one into the other so the fields actually pre-fill on open.
const parseDisplayDate = (str) => {
  const match = String(str || "").match(/^([A-Za-z]{3})\w*\s+(\d{1,2}),\s+(\d{4})$/);
  if (!match) return "";
  const [, mon, day, year] = match;
  const monthNum = MONTH_MAP[mon];
  return monthNum ? `${year}-${monthNum}-${day.padStart(2, "0")}` : "";
};

const parseLocation = (loc) => {
  const parts = String(loc || "").split(" - ");
  return parts.length >= 2
    ? { municipality: parts[0].trim(), venue: parts.slice(1).join(" - ").trim() }
    : { municipality: "", venue: (loc || "").trim() };
};

const parseTimeRange = (timeStr) => {
  const splitTime = (part) => {
    const match = String(part || "").trim().match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
    return match ? { time: match[1], meridiem: match[2].toUpperCase() } : { time: "", meridiem: null };
  };
  const [startPart, endPart] = String(timeStr || "").split(" - ");
  const start = splitTime(startPart);
  const end = splitTime(endPart);
  return {
    startTime: start.time,
    startMeridiem: start.meridiem || "AM",
    endTime: end.time,
    endMeridiem: end.meridiem || "PM",
  };
};

// Masks free-typed digits into "HH:MM" as the person types (e.g. "800" -> "8:00"), so
// start/end time can be entered exactly by keyboard with no native time-picker popup.
const formatTimeInput = (raw) => {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const Label = ({ children, required }) => (
  <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
    {children} {required ? <span className="text-red-500">*</span> : <span className="text-slate-400 font-semibold normal-case">(optional)</span>}
  </label>
);

// Builds the form's field shape from a raw request record — used to re-sync whenever a
// different request is opened for editing.
const buildFormFromRequest = (requestData) => {
  return {
    bloodType: requestData?.bloodTypeNeeded || "A+",
    title: requestData?.title || "",
    municipality: requestData?.municipality || "",
    venue: requestData?.venue || "",
    date: requestData?.requestDate || "",
    maxParticipants:
      requestData?.targetDonors != null
        ? String(requestData.targetDonors)
        : "",
    startTime: requestData?.startTime?.split(" ")[0] || "",
    startMeridiem: requestData?.startTime?.split(" ")[1] || "AM",
    endTime: requestData?.endTime?.split(" ")[0] || "",
    endMeridiem: requestData?.endTime?.split(" ")[1] || "PM",
    priority: requestData?.urgencyLevel || "normal",
    description: requestData?.description || "",
  };
};

export default function EditBloodRequestModal({ isOpen, onClose, requestData, onSave }) {
  const [form, setForm] = useState(() => buildFormFromRequest(requestData));
  const [touched, setTouched] = useState(false);

  // Re-sync the form every time the modal opens (or a different request is passed in while
  // it's already open) — without this, the form only ever reflects whichever request happened
  // to be selected the very first time this component mounted, since it stays mounted
  // (controlled via `isOpen`) rather than remounting per request.
  useEffect(() => {
    if (!isOpen) return;
    setForm(buildFormFromRequest(requestData));
    setTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, requestData]);

  if (!isOpen) return null;

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const isValid =
    form.bloodType !== "" &&
    form.title.trim() !== "" &&
    form.municipality !== "" &&
    form.venue.trim() !== "" &&
    form.date !== "" &&
    form.maxParticipants.trim() !== "" &&
    form.startTime.trim() !== "";

  const handleSubmit = async () => {
    if (!isValid) {
      setTouched(true);
      return;
    }
    const updatedRequest = {
      ...requestData,
      bloodType: form.bloodType,
      title: form.title,
      municipality: form.municipality,
      venue: form.venue,
      date: form.date,
      capacity: Number(form.maxParticipants),
      startTime: `${form.startTime} ${form.startMeridiem}`,
      endTime: form.endTime.trim()
        ? `${form.endTime} ${form.endMeridiem}`
        : "",
      priority: form.priority,
      description: form.description,
    };
    if (onSave) {
      await onSave(updatedRequest);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", duration: 0.4 }}
          className="relative bg-white w-full max-w-[640px] max-h-[90vh] rounded-[28px] shadow-2xl overflow-hidden font-['Google_Sans',_sans-serif] text-slate-700 z-10 flex flex-col"
        >
          {/* Header */}
          <div className="p-6 pb-5 flex items-start justify-between border-b border-slate-100 shrink-0">
            <div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Edit Blood Request</h2>
              <p className="text-xs font-medium text-slate-400 mt-1 leading-relaxed">
                Update the Details of this Blood Request
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-full text-slate-400 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5 overflow-y-auto">
            {/* Blood Type Needed */}
            <div>
              <Label required>Blood Type Needed</Label>
              <p className="text-xs text-slate-400 font-medium -mt-1 mb-3">Select the required blood type for this request.</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {BLOOD_TYPES.map((bt) => {
                  const isSelected = form.bloodType === bt;
                  return (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, bloodType: bt }))}
                      className={`relative rounded-2xl p-[2px] transition-colors cursor-pointer ${isSelected ? "" : "bg-[#F8D9DE] hover:bg-[#F0C4CB]"}`}
                      style={isSelected ? { background: ACCENT_GRADIENT } : undefined}
                    >
                      <div
                        className="relative rounded-[14px] py-5 flex flex-col items-center justify-center gap-1"
                        style={{ background: CARD_GRADIENT }}
                      >
                        {isSelected && (
                          <span
                            className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center shadow-sm"
                            style={{ background: ACCENT_GRADIENT }}
                          >
                            <FiCheck className="w-3 h-3 text-white stroke-[3]" />
                          </span>
                        )}
                        <span className={`text-3xl font-black tracking-tight leading-none ${isSelected ? "text-[#C8102E]" : "text-[#C8102E]/50"}`}>
                          {bt}
                        </span>
                        <span className={`text-[10px] font-black uppercase tracking-widest ${isSelected ? "text-[#C8102E]/80" : "text-[#C8102E]/40"}`}>
                          Blood
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* Request Details */}
            <div>
              <p className="text-sm font-black text-slate-800">Request Details</p>
              <p className="text-xs text-slate-400 font-medium mt-0.5">Provide the title, location, and schedule for this blood request.</p>
            </div>

            {/* Title */}
            <div>
              <Label required>Blood Request Title</Label>
              <input
                type="text"
                value={form.title}
                onChange={update("title")}
                placeholder="e.g. A+ Blood Type Needed"
                className={`${FIELD_CLASS} ${touched && !form.title.trim() ? FIELD_ERROR_CLASS : ""}`}
              />
            </div>

            {/* Municipality + Venue */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Municipality</Label>
                <div className="relative">
                  <select
                    value={form.municipality}
                    onChange={update("municipality")}
                    className={`${FIELD_CLASS} appearance-none cursor-pointer ${touched && !form.municipality ? FIELD_ERROR_CLASS : ""}`}
                  >
                    <option value="">Select Municipality</option>
                    {MUNICIPALITIES.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <Label required>Venue</Label>
                <input
                  type="text"
                  value={form.venue}
                  onChange={update("venue")}
                  placeholder="e.g. Marinduque Provincial Hospital"
                  className={`${FIELD_CLASS} ${touched && !form.venue.trim() ? FIELD_ERROR_CLASS : ""}`}
                />
              </div>
            </div>

            {/* Date + Maximum Participants */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Date</Label>
                <input
                  type="date"
                  min={(requestData?.requestDate || "") >= todayManila() ? todayManila() : undefined}
                  value={form.date}
                  onChange={update("date")}
                  className={`${FIELD_CLASS} ${touched && !form.date ? FIELD_ERROR_CLASS : ""}`}
                />
              </div>
              <div>
                <Label required>Maximum Participants</Label>
                <input
                  type="number"
                  min="1"
                  value={form.maxParticipants}
                  onChange={update("maxParticipants")}
                  placeholder="e.g. 10"
                  className={`${FIELD_CLASS} ${touched && !form.maxParticipants.trim() ? FIELD_ERROR_CLASS : ""}`}
                />
              </div>
            </div>

            {/* Start / End Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Start Time</Label>
                <div className={`flex items-center bg-white border rounded-xl overflow-hidden ${touched && !form.startTime.trim() ? FIELD_ERROR_CLASS : "border-slate-200"}`}>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    value={form.startTime}
                    onChange={(e) => setForm((prev) => ({ ...prev, startTime: formatTimeInput(e.target.value) }))}
                    placeholder="00:00"
                    className="flex-1 min-w-0 px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, startMeridiem: prev.startMeridiem === "AM" ? "PM" : "AM" }))}
                    className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-[#C8102E] cursor-pointer transition-colors"
                  >
                    {form.startMeridiem}
                  </button>
                </div>
              </div>
              <div>
                <Label>End Time</Label>
                <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    value={form.endTime}
                    onChange={(e) => setForm((prev) => ({ ...prev, endTime: formatTimeInput(e.target.value) }))}
                    placeholder="00:00"
                    className="flex-1 min-w-0 px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, endMeridiem: prev.endMeridiem === "AM" ? "PM" : "AM" }))}
                    className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-[#C8102E] cursor-pointer transition-colors"
                  >
                    {form.endMeridiem}
                  </button>
                </div>
              </div>
            </div>

            {/* Priority Level */}
            <div>
              <Label required>Priority Level</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, priority: "normal" }))}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    form.priority === "normal" ? "border-[#870013] bg-slate-50" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      form.priority === "normal" ? "border-[#870013]" : "border-slate-300"
                    }`}
                  >
                    {form.priority === "normal" && <span className="w-2 h-2 rounded-full bg-[#870013]" />}
                  </span>
                  <div>
                    <span className="text-sm font-bold text-slate-800">Normal Priority</span>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">Standard processing timeline</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, priority: "high" }))}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    form.priority === "high" ? "border-[#C8102E] bg-red-50/50" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      form.priority === "high" ? "border-[#C8102E]" : "border-slate-300"
                    }`}
                  >
                    {form.priority === "high" && <span className="w-2 h-2 rounded-full bg-[#C8102E]" />}
                  </span>
                  <div>
                    <span className="text-sm font-bold text-slate-800">High Priority</span>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">Urgent — requires immediate attention</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Description */}
            <div>
              <Label>Description</Label>
              <textarea
                value={form.description}
                onChange={update("description")}
                placeholder="Provide additional context or instructions for responding donors."
                rows={3}
                className={`${FIELD_CLASS} resize-none`}
              />
            </div>

            {touched && !isValid && (
              <p className="text-xs font-semibold text-red-500">Please fill out all required fields.</p>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <p className="text-xs text-slate-400 font-medium">
              <span className="text-red-500 font-bold">*</span> Required fields
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                style={{ background: RED_GRADIENT, borderRadius: "100px" }}
                className="px-5 py-2.5 text-white text-sm font-bold shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
              >
                Save Changes
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}