import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiInfo } from "react-icons/fi";

// --- CUSTOM CHECK ICON IMPORT ---
import CheckIcon from "../../../assets/images/Icons/Check-Icon.png";

// --- BRAND GRADIENT (Matches the precise red-to-dark-red styling) ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

export default function MarkAsCompleted({ isOpen, onClose, onConfirm }) {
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
            className="relative bg-white rounded-[24px] max-w-md w-full p-6 shadow-2xl font-['Google_Sans',_sans-serif] z-10 flex flex-col gap-4"
          >
            {/* Top Custom Asset Check Icon Box */}
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
              <img src={CheckIcon} alt="Check" className="w-6 h-6 object-contain" />
            </div>

            {/* Scaled-down Typography Content */}
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                Mark Donation Drive as Completed?
              </h3>
              <p className="text-slate-500 text-sm font-medium leading-relaxed">
                This will close the donation drive, prevent further attendance updates, and record it as successfully completed.
              </p>
            </div>

            {/* Blue Disclaimer Notice Banner */}
            <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5 flex items-start gap-2.5">
              <FiInfo className="text-blue-600 text-base shrink-0 mt-0.5" />
              <p className="text-blue-700 text-xs leading-relaxed">
                This action cannot be reversed. All registered participants will be notified.
              </p>
            </div>

            {/* Footer Buttons Container */}
            <div className="flex items-center justify-end gap-2.5 mt-2 pt-3 border-t border-slate-50">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                style={{ background: RED_GRADIENT }}
                className="px-4.5 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity flex items-center gap-1.5 cursor-pointer"
              >
                <img src={CheckIcon} alt="" className="w-3.5 h-3.5 object-contain brightness-0 invert" /> Mark as Completed
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}