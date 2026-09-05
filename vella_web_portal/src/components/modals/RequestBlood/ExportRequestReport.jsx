import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiDownload } from "react-icons/fi";
import PdfIconImg from "../../../assets/images/Icons/PDF-Icon.png";
import ExcelIconImg from "../../../assets/images/Icons/Excel-Icon.png";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

export default function ExportRequestReportModal({ isOpen, onClose, onExport, requestTitle }) {
  const [format, setFormat] = useState("pdf");
  const [scope, setScope] = useState("entire"); // "entire" | "filtered"

  const handleExport = () => {
    onExport({ format, scope });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="relative w-full max-w-[440px] bg-white rounded-[28px] overflow-hidden shadow-2xl z-10 font-['Google_Sans',_sans-serif]"
          >
            {/* Header */}
            <div className="p-6 pb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-rose-50 flex items-center justify-center border border-rose-100/50 shrink-0">
                  <FiDownload className="w-4.5 h-4.5 text-[#C8102E]" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight leading-tight">
                    Export Request Report
                  </h2>
                  <p className="text-xs font-medium text-slate-400 mt-0.5">
                    {requestTitle ? (
                      <>Generate an official report for <span className="font-bold text-slate-500">{requestTitle}</span>.</>
                    ) : (
                      "Generate an official report for this completed blood request."
                    )}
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

            {/* Body */}
            <div className="px-6 pb-2 space-y-5">
              {/* Export Format */}
              <div className="space-y-2">
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Export Format
                </span>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setFormat("pdf")}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer bg-rose-50/50 ${
                      format === "pdf" ? "border-2 border-[#C8102E]" : "border-rose-50"
                    }`}
                  >
                    <img src={PdfIconImg} alt="PDF" className="w-9 h-9 object-contain shrink-0" />
                    <div>
                      <span className="text-sm font-bold text-slate-800">
                        PDF <span className="text-slate-400 font-medium">.pdf</span>
                      </span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Best for printing and official documentation.
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat("excel")}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer bg-emerald-50/50 ${
                      format === "excel" ? "border-2 border-[#C8102E]" : "border-emerald-50"
                    }`}
                  >
                    <img src={ExcelIconImg} alt="Excel" className="w-9 h-9 object-contain shrink-0" />
                    <div>
                      <span className="text-sm font-bold text-slate-800">
                        Excel <span className="text-slate-400 font-medium">.xlsx</span>
                      </span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Best for record keeping and spreadsheet analysis.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Export Scope */}
              <div className="space-y-2">
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Export Scope
                </span>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setScope("entire")}
                    className={`w-full flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      scope === "entire" ? "border-2 border-[#C8102E] bg-rose-50/50" : "border-slate-100 bg-white"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                        scope === "entire" ? "border-[#C8102E]" : "border-slate-300"
                      }`}
                    >
                      {scope === "entire" && <span className="w-2 h-2 rounded-full bg-[#C8102E]" />}
                    </span>
                    <div>
                      <span className="text-sm font-bold text-slate-800">Entire Request Report</span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Export the complete report for this blood request, including all participant records.
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope("filtered")}
                    className={`w-full flex items-start gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      scope === "filtered" ? "border-2 border-[#C8102E] bg-rose-50/50" : "border-slate-100 bg-white"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                        scope === "filtered" ? "border-[#C8102E]" : "border-slate-300"
                      }`}
                    >
                      {scope === "filtered" && <span className="w-2 h-2 rounded-full bg-[#C8102E]" />}
                    </span>
                    <div>
                      <span className="text-sm font-bold text-slate-800">Filtered Participant Records</span>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Export only the participant records matching the current search and filters.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-5 mt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-slate-500 hover:text-slate-700 text-sm font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                style={{ background: RED_GRADIENT }}
                className="px-5 py-2.5 text-white text-sm font-bold rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <FiDownload className="w-4 h-4" />
                Export Report
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}