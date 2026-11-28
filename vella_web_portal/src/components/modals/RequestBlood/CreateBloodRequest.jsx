import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { todayManila } from "../../../lib/formatDate";
import { FiX, FiPlus, FiChevronDown, FiCheck } from "react-icons/fi";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";
// --- Blood type card gradients (exact stops from Figma) ---
const CARD_GRADIENT = "linear-gradient(135deg, #FFFFFF 0%, #FFF8F9 50%, #FDEDEE 100%)"; // unselected + selected card fill
const ACCENT_GRADIENT = "linear-gradient(135deg, #600000 0%, #BD001B 51%, #C80017 100%)"; // selected border + checkmark badge

const MUNICIPALITIES = ["Boac", "Mogpog", "Sta. Cruz", "Gasan", "Buenavista", "Torrijos"];
const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const FIELD_CLASS =
  "w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium text-slate-800";

const FIELD_ERROR_CLASS = "border-red-400 ring-1 ring-red-200";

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

export default function CreateBloodRequestModal({ isOpen, onClose, onCreate }) {
  const [bloodType, setBloodType] = useState("A+");
  const [title, setTitle] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState("");
  const [maxParticipants, setMaxParticipants] = useState("");
  const [startTime, setStartTime] = useState("");
  const [startPeriod, setStartPeriod] = useState("AM");
  const [endTime, setEndTime] = useState("");
  const [endPeriod, setEndPeriod] = useState("PM");
  const [priority, setPriority] = useState("normal"); // "normal" | "high"
  const [description, setDescription] = useState("");

  const [touched, setTouched] = useState(false);

  if (!isOpen) return null;

  const resetFields = () => {
    setBloodType("A+");
    setTitle("");
    setMunicipality("");
    setVenue("");
    setDate("");
    setMaxParticipants("");
    setStartTime("");
    setStartPeriod("AM");
    setEndTime("");
    setEndPeriod("PM");
    setPriority("normal");
    setDescription("");
    setTouched(false);
  };

  const handleClose = () => {
    resetFields();
    onClose();
  };

  const isValid =
    bloodType !== "" &&
    title.trim() !== "" &&
    municipality !== "" &&
    venue.trim() !== "" &&
    date !== "" &&
    maxParticipants.trim() !== "" &&
    startTime.trim() !== "";

  const handleSubmit = async () => {
    if (!isValid) {
      setTouched(true);
      return;
    }
    const newRequest = {
      bloodType,
      title,
      municipality,
      venue,
      date,
      maxParticipants: Number(maxParticipants),
      startTime: `${startTime} ${startPeriod}`,
      endTime: endTime.trim() ? `${endTime} ${endPeriod}` : "",
      priority,
      description,
    };
    if (onCreate) {
      await onCreate(newRequest);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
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
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Create Blood Request</h2>
              <p className="text-xs font-medium text-slate-400 mt-1 leading-relaxed">
                Publish an emergency blood request to find matching donors.
              </p>
            </div>
            <button
              onClick={handleClose}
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
                  const isSelected = bloodType === bt;
                  return (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setBloodType(bt)}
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
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. A+ Blood Type Needed"
                className={`${FIELD_CLASS} ${touched && !title.trim() ? FIELD_ERROR_CLASS : ""}`}
              />
            </div>

            {/* Municipality + Venue */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Municipality</Label>
                <div className="relative">
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className={`${FIELD_CLASS} appearance-none cursor-pointer ${touched && !municipality ? FIELD_ERROR_CLASS : ""}`}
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
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. Marinduque Provincial Hospital"
                  className={`${FIELD_CLASS} ${touched && !venue.trim() ? FIELD_ERROR_CLASS : ""}`}
                />
              </div>
            </div>

            {/* Date + Maximum Participants */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Date</Label>
                <input
                  type="date"
                  min={todayManila()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`${FIELD_CLASS} ${touched && !date ? FIELD_ERROR_CLASS : ""}`}
                />
              </div>
              <div>
                <Label required>Maximum Participants</Label>
                <input
                  type="number"
                  min="1"
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(e.target.value)}
                  placeholder="e.g. 10"
                  className={`${FIELD_CLASS} ${touched && !maxParticipants.trim() ? FIELD_ERROR_CLASS : ""}`}
                />
              </div>
            </div>

            {/* Start / End Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Start Time</Label>
                <div className={`flex items-center bg-white border rounded-xl overflow-hidden ${touched && !startTime.trim() ? FIELD_ERROR_CLASS : "border-slate-200"}`}>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    value={startTime}
                    onChange={(e) => setStartTime(formatTimeInput(e.target.value))}
                    placeholder="00:00"
                    className="flex-1 min-w-0 px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setStartPeriod((p) => (p === "AM" ? "PM" : "AM"))}
                    className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-[#C8102E] cursor-pointer transition-colors"
                  >
                    {startPeriod}
                  </button>
                </div>
              </div>
              <div>
                <Label required>End Time</Label>
                <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    value={endTime}
                    onChange={(e) => setEndTime(formatTimeInput(e.target.value))}
                    placeholder="00:00"
                    className="flex-1 min-w-0 px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEndPeriod((p) => (p === "AM" ? "PM" : "AM"))}
                    className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-[#C8102E] cursor-pointer transition-colors"
                  >
                    {endPeriod}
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
                  onClick={() => setPriority("normal")}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    priority === "normal" ? "border-[#870013] bg-slate-50" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      priority === "normal" ? "border-[#870013]" : "border-slate-300"
                    }`}
                  >
                    {priority === "normal" && <span className="w-2 h-2 rounded-full bg-[#870013]" />}
                  </span>
                  <div>
                    <span className="text-sm font-bold text-slate-800">Normal Priority</span>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">Standard processing timeline</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPriority("high")}
                  className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    priority === "high" ? "border-[#C8102E] bg-red-50/50" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      priority === "high" ? "border-[#C8102E]" : "border-slate-300"
                    }`}
                  >
                    {priority === "high" && <span className="w-2 h-2 rounded-full bg-[#C8102E]" />}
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
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
                onClick={handleClose}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                style={{ background: RED_GRADIENT, borderRadius: "100px" }}
                className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <FiPlus className="text-base" /> Create Blood Request
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}