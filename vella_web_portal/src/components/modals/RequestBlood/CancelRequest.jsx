import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiInfo } from "react-icons/fi";

// --- IMPORT THE CLOSE ASSET SPECIFIED ---
import CrossIcon from "../../../assets/images/Icons/Cross-Icon.png"; 

// --- REUSED BRAND GRADIENTS FROM PARENT ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

export default function CancelRequestModal({ isOpen, onClose, onConfirm }) {
  const [reason, setReason] = useState("");

  const handleSave = () => {
    onConfirm({ reason });
    setReason(""); // Reset field state on action completion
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
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          {/* Modal Box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-[540px] bg-white rounded-[28px] overflow-hidden shadow-2xl z-10 font-['Google_Sans',_sans-serif]"
          >
{/* Header Area with Cross Icon Asset */}
<div className="p-6 pb-4 flex items-start justify-between">
  <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center border border-red-100/50">
    <img 
      src={CrossIcon} 
      alt="Cancel Request" 
      className="w-8 h-8 object-contain" 
    />
  </div>
</div>
            {/* Main Content Area */}
            <div className="px-8 pb-6 space-y-5">
              <div className="space-y-2.5">
                <h2 className="text-[26px] font-black text-slate-900 tracking-tight leading-tight">
                  Cancel Blood Request?
                </h2>
                <p className="text-[15px] font-medium text-slate-500 leading-relaxed">
                  This blood request will be marked as Cancelled. Registration will close, and the request will remain available for historical reporting.
                </p>
              </div>

              {/* Optional Textarea Field */}
              <div className="space-y-2">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Reason for Cancellation <span className="text-slate-300 font-bold normal-case">(optional)</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder='e.g. "Blood requirement fulfilled externally" or "Request created in error."'
                  rows={3}
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all font-medium resize-none leading-relaxed"
                />
              </div>

              {/* Notice Informational Callout Banner */}
              <div className="flex items-start gap-3 p-4 bg-[#F2F7FE] border border-[#E1EEFE] rounded-2xl text-[#1D63CB]">
                <FiInfo className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-[13px] font-bold leading-relaxed">
                  Registered participants will automatically receive a cancellation notification.
                </p>
              </div>
            </div>

            {/* Footer Control Panel */}
            <div className="px-8 py-5 bg-[#FAFAFA] border-t border-slate-50 flex items-center justify-end gap-3">
              <button
                onClick={onClose}
                className="px-6 h-11 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-sm font-bold rounded-2xl transition-all cursor-pointer shadow-sm"
              >
                Keep Request
              </button>
              <button
                onClick={handleSave}
                style={{ background: RED_GRADIENT }}
                className="px-6 h-11 text-white text-sm font-bold flex items-center gap-2 rounded-2xl shadow-md hover:opacity-95 transition-all cursor-pointer"
              >
                ✓ Cancel Request
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}