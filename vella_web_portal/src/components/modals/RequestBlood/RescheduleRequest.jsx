import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { todayManila } from "../../../lib/formatDate";
import { FiX, FiInfo, FiCheck } from "react-icons/fi";

// --- BRAND GRADIENT (Matches the precise red-to-dark-red styling) ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// Strips non-digits, caps at 4 digits (HHMM), and auto-inserts the colon as you type
const formatTimeInput = (raw) => {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

// --- CUSTOM 12-HOUR TIME FIELD — free-typed "HH:MM" + a clickable AM/PM toggle,
// styled as a single pill to match the reference design (not the native browser time input) ---
const TimeField = ({ label, required, value, onChange, period, onTogglePeriod }) => (
  <div className="space-y-1.5">
    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    <div className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 focus-within:border-slate-400 transition-colors">
      <input
        type="text"
        inputMode="numeric"
        maxLength={5}
        value={value}
        onChange={(e) => onChange(formatTimeInput(e.target.value))}
        placeholder="00:00"
        required={required}
        pattern="^(0?[1-9]|1[0-2]):[0-5][0-9]$"
        title="Enter a time as HH:MM, e.g. 09:00"
        className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder-slate-300 focus:outline-none"
      />
      <button
        type="button"
        onClick={onTogglePeriod}
        className="pl-3 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer shrink-0"
      >
        {period}
      </button>
    </div>
  </div>
);

export default function RescheduleBloodRequest({ isOpen, onClose, onSave, requestLabel = "O+ Blood Request" }) {
  const [newDate, setNewDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [startPeriod, setStartPeriod] = useState("AM");
  const [endTime, setEndTime] = useState("");
  const [endPeriod, setEndPeriod] = useState("PM");
  const [reason, setReason] = useState("");

  const togglePeriod = (setter) => setter((prev) => (prev === "AM" ? "PM" : "AM"));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      newDate,
      startTime: `${startTime} ${startPeriod}`,
      endTime: `${endTime} ${endPeriod}`,
      reason,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="relative bg-white rounded-[28px] max-w-lg w-full p-6 shadow-2xl font-['Google_Sans',_sans-serif] z-10"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                  Postpone / Reschedule Blood Request
                </h3>
                <p className="text-slate-400 text-sm font-medium mt-0.5">
                  {requestLabel}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">

              {/* New Date Input */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  New Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  min={todayManila()}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder-slate-300 focus:outline-none focus:border-slate-400 transition-colors"
                />
              </div>

              {/* Time Fields Grid */}
              <div className="grid grid-cols-2 gap-4">
                <TimeField
                  label="Start Time"
                  required
                  value={startTime}
                  onChange={setStartTime}
                  period={startPeriod}
                  onTogglePeriod={() => togglePeriod(setStartPeriod)}
                />
                <TimeField
                  label="End Time"
                  required
                  value={endTime}
                  onChange={setEndTime}
                  period={endPeriod}
                  onTogglePeriod={() => togglePeriod(setEndPeriod)}
                />
              </div>

              {/* Reason For Rescheduling */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Reason for Rescheduling <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder='e.g. "Emergency department availability" or "Hospital schedule adjustment."'
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-400 transition-colors resize-none"
                />
              </div>

              {/* Blue Disclaimer Notice Banner */}
              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5 flex items-start gap-2.5">
                <FiInfo className="text-blue-600 text-base shrink-0 mt-0.5" />
                <p className="text-blue-700 text-xs font-semibold leading-relaxed">
                  Registered participants will automatically receive the updated schedule.
                </p>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-50">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ background: RED_GRADIENT }}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity flex items-center gap-1.5 cursor-pointer"
                >
                  <FiCheck className="text-sm stroke-[3]" /> Reschedule
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}