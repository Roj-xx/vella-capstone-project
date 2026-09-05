import React from "react";
import { motion, AnimatePresence } from "framer-motion";

// --- IMPORT THE ABSENCE ASSET SPECIFIED ---
// NOTE: the file on disk is spelled "Abscence-Icon.png" (typo in the
// asset filename itself) — importing it as-is so the build resolves.
import AbsenceIcon from "../../../assets/images/Icons/Abscence-Icon.png";

// --- SAME GRADIENT STOPS SAMPLED FROM THE FIGMA "Mark as Absent" BUTTON ---
const RED_GRADIENT = "linear-gradient(90deg, #600000 0%, #BD001B 51%, #C80017 100%)";

export default function MarkAbsenceModal({ isOpen, participantName, onCancel, onConfirm }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Shadow Overlay — same treatment as the rest of the app's modals
              (CreateDonationDrive, EditDonationDrive, BannerTemplateGallery): a slate
              tint rather than pure black, with a light 2px blur instead of Tailwind's
              default "sm" (4px), which reads as noticeably heavier side-by-side. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />

          {/* Modal Box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative w-full max-w-[540px] bg-white rounded-[28px] overflow-hidden shadow-2xl z-10 font-['Google_Sans',_sans-serif]"
          >
            {/* Header Area with Absence Icon Asset */}
            <div className="p-6 pb-4 flex items-start justify-between">
              <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center border border-amber-100/50">
                <img
                  src={AbsenceIcon}
                  alt="Mark Absence"
                  className="w-8 h-8 object-contain"
                />
              </div>
            </div>

            {/* Main Content Area */}
            <div className="px-8 pb-6 space-y-2.5">
              <h2 className="text-[26px] font-black text-slate-900 tracking-tight leading-tight">
                Confirm Absence?
              </h2>
              <p className="text-[15px] font-medium text-slate-500 leading-relaxed">
                This will Mark{" "}
                <span className="font-bold text-slate-900">{participantName}</span>{" "}
                as absent for this donation drive. You can update the attendance status later if needed.
              </p>
            </div>

            {/* Footer Control Panel */}
            <div className="px-8 py-5 bg-[#FAFAFA] border-t border-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="px-6 h-11 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-bold rounded-2xl transition-all cursor-pointer shadow-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                style={{ background: RED_GRADIENT }}
                className="px-6 h-11 text-white text-sm font-bold flex items-center gap-2 rounded-2xl shadow-[0_0_18px_rgba(200,0,23,0.45)] hover:opacity-95 transition-all cursor-pointer"
              >
                Mark as Absent
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}