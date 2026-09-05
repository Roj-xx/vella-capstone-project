import React, { useState } from "react";
import { motion } from "framer-motion";
import { FiX, FiChevronDown } from "react-icons/fi";

// --- CUSTOM IMAGE ICON ASSETS IMPORTS ---
import CrossIcon from "../../../assets/images/Icons/Cross-Icon.png";

export default function RejectDonor({ isOpen, onClose, onConfirm, donorData }) {
  if (!isOpen || !donorData) return null;

  const donorName = donorData.name || "Myren Joy N. Lawig";
  
  // State management for inputs
  const [rejectionReason, setRejectionReason] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");

  // Exact required rejection reasons
  const handlingReasons = [
    "Missing required information",
    "Incorrect personal information",
    "Invalid donor information",
    "Duplicate donor profile",
    "Incomplete donor information",
    "Other"
  ];

  // Logic condition verification
  const isButtonDisabled = !rejectionReason || (rejectionReason === "Other" && !additionalNotes.trim());

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-x-hidden">
      {/* Backdrop Blur Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
      />

      {/* Dialog View Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="relative bg-white w-full max-w-[500px] rounded-[28px] shadow-2xl flex flex-col overflow-hidden font-sans p-8 text-left"
      >
        {/* Top Absolute Dismiss Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer z-10"
        >
          <FiX className="w-5 h-5" />
        </button>

        {/* --- LEFT-ALIGNED VERTICAL HEADER STACK --- */}
        <div className="flex flex-col items-start select-none">
          {/* Top Status Cross-Icon Decoration Container */}
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-100 flex items-center justify-center p-3 shrink-0 shadow-2xs mb-4">
            <img src={CrossIcon} alt="" className="w-full h-full object-contain" />
          </div>
          
          {/* Header Typography Content */}
          <div>
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">
              Reject Donor Submission?
            </h3>
            <p className="text-[14px] text-slate-400 font-bold mt-1.5">
              Reviewing submission for <span className="text-slate-600 font-extrabold">“{donorName}”</span>
            </p>
          </div>
        </div>

        {/* --- MAIN PARAGRAPH QUESTION CONTEXT --- */}
        <div className="mt-5">
          <p className="text-[14px] text-slate-500 leading-relaxed font-normal">
            Rejecting this submission will return the donor profile for correction. The donor will be notified to review, update, and resubmit the profile for verification.
          </p>
        </div>

        {/* --- FORM OPTIONS AREA --- */}
        <div className="mt-5 space-y-4">
          {/* Dropdown Input Block */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-bold text-slate-400 uppercase tracking-wider select-none">
              Reason for Rejection *
            </label>
            <div className="relative w-full">
              <select
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (e.target.value !== "Other") {
                    setAdditionalNotes("");
                  }
                }}
                className="w-full appearance-none bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 text-[13px] font-medium rounded-xl px-4 py-3 pr-10 focus:outline-hidden focus:border-red-500/50 focus:bg-white transition-all cursor-pointer"
              >
                <option value="" disabled hidden>Select a reason</option>
                {handlingReasons.map((reason, index) => (
                  <option key={index} value={reason}>{reason}</option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <FiChevronDown className="w-4 h-4 stroke-[2.5]" />
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              The selected reason will be shared with the donor to help them correct their submission.
            </p>
          </div>

          {/* CONDITIONAL TEXTAREA: Only renders when option "Other" is picked */}
          {rejectionReason === "Other" && (
            <div className="flex flex-col gap-1.5 pt-1">
              <label className="text-[12px] font-bold text-slate-400 uppercase tracking-wider select-none">
                Additional Comments (Optional)
              </label>
              <textarea
                rows={3}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Provide additional details..."
                className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 text-[13px] font-medium rounded-xl px-4 py-3 focus:outline-hidden focus:border-red-500/50 focus:bg-white transition-all resize-none placeholder-slate-400 leading-relaxed"
              />
            </div>
          )}
        </div>

        {/* --- ACTION FOOTER BUTTONS PANEL --- */}
        <div className="flex items-center justify-end gap-3 mt-7 w-full select-none">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-[13px] font-bold rounded-xl transition-all cursor-pointer shadow-3xs"
          >
            Cancel
          </button>
          
          <button
            type="button"
            disabled={isButtonDisabled}
            onClick={() => {
              if (onConfirm) {
                const adminRemarks =
                  rejectionReason === "Other"
                    ? `${rejectionReason}: ${additionalNotes.trim()}`
                    : rejectionReason;

                onConfirm({
                  ...donorData,
                  adminRemarks,
                });
              }

              onClose();
            }}
            /* Modified colors dynamically: active uses clear red-600, disabled maps to your custom Figma code #FFC9C9 */
            style={{ backgroundColor: isButtonDisabled ? '#FFC9C9' : undefined }}
            className="px-5 py-3 bg-red-600 hover:bg-red-700 disabled:text-white disabled:cursor-not-allowed text-white text-[13px] font-bold rounded-xl transition-all cursor-pointer shadow-2xs flex items-center justify-center gap-2"
          >
            {/* Minimal circle-cross container icon inside the CTA button */}
            <div className="w-4 h-4 rounded-full border border-white/80 flex items-center justify-center shrink-0">
              <FiX className="w-2.5 h-2.5 stroke-[3]" />
            </div>
            Reject Submission
          </button>
        </div>

      </motion.div>
    </div>
  );
}