import React from "react";
import { motion } from "framer-motion";
import { FiX } from "react-icons/fi";

// --- CUSTOM IMAGE ICON ASSETS IMPORTS ---
import CheckIcon from "../../../assets/images/Icons/Check-Icon.png";
import CheckWhiteIcon from "../../../assets/images/Icons/CheckWhite-Icon.png";

export default function ApproveDonor({ isOpen, onClose, onConfirm, donorData }) {
  if (!isOpen || !donorData) return null;

  const donorName = donorData.name || "Myren Joy N. Lawig";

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

      {/* Dialog View Card - MAX WIDTH INCREMENTED TO 500PX */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="relative bg-white w-full max-w-[500px] rounded-[28px] shadow-2xl flex flex-col overflow-hidden font-['Inter',_sans-serif] p-8 text-left"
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
          {/* Top Status Check-Icon Decoration - EMBOLDENED ICON BADGE */}
          <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center p-3 shrink-0 shadow-2xs mb-4">
            <img src={CheckIcon} alt="" className="w-full h-full object-contain" />
          </div>
          
          {/* Header Typography Content - BOOSTED TO text-lg & text-[14px] */}
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight">
              Approve Donor
            </h3>
            <p className="text-[14px] text-slate-400 font-bold mt-1.5">
              Reviewing submission for <span className="text-slate-600 font-extrabold">“{donorName}”</span>
            </p>
          </div>
        </div>

        {/* --- MAIN PARAGRAPH QUESTION CONTEXT - INCREASED TO text-[14px] --- */}
        <div className="mt-5">
          <p className="text-[14px] text-slate-500 leading-relaxed font-medium">
            Are you sure you want to approve this donor? Once approved, the donor profile will be verified, allowing the donor to access features available to verified donors.
          </p>
        </div>

        {/* --- GREEN BACKGROUND CONFIRMATION CHECKLIST BLOCK - BROADER PADDING, GAPS & text-[13px] --- */}
        <div className="mt-6 bg-emerald-50/60 border border-emerald-100/70 rounded-2xl p-5 space-y-4 select-none">
          
          {/* Checklist Item 1 */}
          <div className="flex items-center gap-3.5">
            <div className="w-5 h-5 shrink-0 flex items-center justify-center">
              <img src={CheckIcon} alt="" className="w-full h-full object-contain" />
            </div>
            <span className="text-[13px] font-bold text-slate-600 tracking-wide">
              Unique Donor ID generated automatically
            </span>
          </div>

          {/* Checklist Item 2 */}
          <div className="flex items-center gap-3.5">
            <div className="w-5 h-5 shrink-0 flex items-center justify-center">
              <img src={CheckIcon} alt="" className="w-full h-full object-contain" />
            </div>
            <span className="text-[13px] font-bold text-slate-600 tracking-wide">
              Donor status updated to Verified
            </span>
          </div>

          {/* Checklist Item 3 */}
          <div className="flex items-center gap-3.5">
            <div className="w-5 h-5 shrink-0 flex items-center justify-center">
              <img src={CheckIcon} alt="" className="w-full h-full object-contain" />
            </div>
            <span className="text-[13px] font-bold text-slate-600 tracking-wide">
              Moved to Approved Donors
            </span>
          </div>

        </div>

        {/* --- ACTION BUTTON FOOTER ROW - SCALED PADDING & text-[13px] --- */}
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
            onClick={() => {
              if (onConfirm) onConfirm(donorData);
              onClose();
            }}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-bold rounded-xl transition-all cursor-pointer shadow-sm shadow-emerald-600/10 flex items-center gap-2"
          >
            <img src={CheckWhiteIcon} alt="" className="w-4 h-4 object-contain shrink-0" />
            Approve Donor
          </button>
        </div>

      </motion.div>
    </div>
  );
}