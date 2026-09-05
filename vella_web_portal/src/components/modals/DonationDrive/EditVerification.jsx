import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiX, FiCheck } from "react-icons/fi";

// --- IMPORT THE ICONS SPECIFIED ---
// Adjust these paths if your icons live somewhere other than
// src/assets/images/Icons/ relative to this file's final location.
import DonationVerifiedIcon from "../../../assets/images/Icons/DonationVerified-Icon.png";
import DeferredPlainIcon from "../../../assets/images/Icons/DeferredPlain-Icon.png";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

const OUTCOME_OPTIONS = [
  {
    value: "verified",
    label: "Donation Verified",
    description: "Blood was accepted and will be counted as a successful donation.",
    icon: DonationVerifiedIcon,
    selectedStyles: "border-emerald-300 bg-emerald-50/60",
  },
  {
    value: "deferred",
    label: "Donation Deferred",
    description: "Blood was collected but cannot be accepted after evaluation.",
    icon: DeferredPlainIcon,
    selectedStyles: "border-amber-300 bg-amber-50/60",
  },
];

export default function UpdateVerificationModal({ isOpen, onClose, onSave, participant }) {
  const [outcome, setOutcome] = useState("verified");
  const [remarks, setRemarks] = useState("");

  // Reset the form whenever a different participant's row is opened
  useEffect(() => {
    if (isOpen) {
      const isDeferredLike =
        participant?.verificationOutcome === "deferred" ||
        participant?.donationStatus === "not_donated";
      setOutcome(isDeferredLike ? "deferred" : "verified");
      setRemarks("");
    }
  }, [isOpen, participant]);

  if (!isOpen || !participant) return null;

  const initials =
    participant.initial ||
    (participant.name || "")
      .trim()
      .split(/\s+/)
      .map((p) => p.charAt(0))
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 overflow-x-hidden">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
      />

      {/* Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-white w-full max-w-[560px] rounded-[28px] shadow-2xl flex flex-col overflow-hidden font-['Google_Sans',_sans-serif]"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Update Verification</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Update this participant's collection status and verification outcome.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all cursor-pointer shrink-0"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="border-t border-slate-100" />

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          {/* Participant card */}
          <div className="flex items-center gap-3 px-4 py-3 bg-slate-50/70 border border-slate-100 rounded-2xl">
            <div
              className="w-11 h-11 rounded-full text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm"
              style={{ background: RED_GRADIENT }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{participant.name}</p>
              <p className="text-xs font-mono font-semibold text-slate-400 mt-0.5">{participant.donorId || participant.code}</p>
            </div>
          </div>

          {/* Verification outcome options */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
              Verification Outcome
            </span>
            <div className="space-y-2.5">
              {OUTCOME_OPTIONS.map((opt) => {
                const selected = outcome === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setOutcome(opt.value)}
                    className={`w-full flex items-start gap-3 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      selected ? opt.selectedStyles : "border-slate-200 bg-slate-50/40 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? "border-[#C8102E]" : "border-slate-300"
                      }`}
                    >
                      {selected && <span className="w-2 h-2 rounded-full bg-[#C8102E]" />}
                    </span>
                    <img src={opt.icon} alt="" className="w-4 h-4 object-contain shrink-0 mt-0.5" />
                    <div>
                      <span className="text-sm font-bold text-slate-800">{opt.label}</span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">{opt.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-2">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
              Remarks <span className="normal-case font-semibold text-slate-300">(Optional)</span>
            </span>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add optional administrative remarks..."
              rows={3}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all font-medium resize-none leading-relaxed"
            />
          </div>
        </div>

        <div className="border-t border-slate-100" />

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 text-sm font-bold rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave && onSave({ outcome, remarks })}
            style={{ background: RED_GRADIENT }}
            className="px-5 py-2.5 text-white text-sm font-bold rounded-xl shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center gap-2"
          >
            <FiCheck className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </motion.div>
    </div>
  );
}