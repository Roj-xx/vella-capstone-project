import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiInfo, FiX } from "react-icons/fi";

// --- REUSED ICON FROM EXISTING ASSETS (outlined archive icon, amber) ---
import DeferredIcon from "../../../assets/images/Icons/Defer-Icon.png";

// --- REUSED BRAND GRADIENT FROM OTHER MODALS ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

export default function DeferDonationModal({ isOpen, onClose, onConfirm }) {
  const [remarks, setRemarks] = useState("");

  const handleConfirm = () => {
    onConfirm({ remarks });
    setRemarks(""); // Reset field state on action completion
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Shadow Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          />

          {/* Modal Box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-[540px] bg-white rounded-[28px] overflow-hidden shadow-2xl z-10 font-['Google_Sans',_sans-serif]"
          >
            {/* Header */}
            <div className="p-6 pb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center border border-amber-100/50 shrink-0">
                  <img src={DeferredIcon} alt="Defer Donation" className="w-7 h-7 object-contain" />
                </div>
                <div>
                  <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-tight">
                    Defer Donation
                  </h2>
                  <p className="text-sm font-medium text-slate-400 mt-0.5">
                    Blood collected but cannot be accepted
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all cursor-pointer shrink-0"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            {/* Main Content Area */}
            <div className="px-8 pb-6 space-y-5">
              {/* Deferral Remarks Field */}
              <div className="space-y-2">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Deferral Remarks <span className="text-slate-300 font-bold normal-case">(Optional)</span>
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Add optional remarks regarding the deferred donation..."
                  rows={4}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all font-medium resize-none leading-relaxed"
                />
              </div>

              {/* Notice Informational Callout Banner */}
              <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800">
                <FiInfo className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-[13px] font-semibold leading-relaxed">
                  Deferred donations are recorded in the <span className="font-black">Deferred Donations</span> module and do not count as successful donations.
                </p>
              </div>
            </div>

            {/* Footer Control Panel */}
            <div className="px-8 py-5 bg-[#FAFAFA] border-t border-slate-50 flex items-center justify-end gap-3">
              <button
                onClick={onClose}
                className="px-6 h-11 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-bold rounded-2xl transition-all cursor-pointer shadow-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                style={{ background: RED_GRADIENT }}
                className="px-6 h-11 text-white text-sm font-bold rounded-2xl shadow-md hover:opacity-95 transition-all cursor-pointer"
              >
                Confirm Deferral
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}