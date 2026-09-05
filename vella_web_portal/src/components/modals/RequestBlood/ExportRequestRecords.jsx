import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiDownload, FiCalendar } from "react-icons/fi";
import PdfIconImg from "../../../assets/images/Icons/PDF-Icon.png";
import ExcelIconImg from "../../../assets/images/Icons/Excel-Icon.png";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const YEARS = ["2026", "2025", "2024", "2023"];

const PERIOD_TABS = [
  { id: "monthly", label: "Monthly" },
  { id: "annually", label: "Annually" },
  { id: "custom", label: "Custom Range" },
];

export default function ExportRequestRecordsModal({ isOpen, onClose, onExport }) {
  const [format, setFormat] = useState("pdf");
  const [period, setPeriod] = useState("monthly");
  const [month, setMonth] = useState("August");
  const [year, setYear] = useState("2026");
  const [reportingYear, setReportingYear] = useState("2026");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleExport = () => {
    const payload =
      period === "monthly"
        ? { format, period, month, year }
        : period === "annually"
        ? { format, period, reportingYear }
        : { format, period, startDate, endDate };
    onExport(payload);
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
                    Export Request Records
                  </h2>
                  <p className="text-xs font-medium text-slate-400 mt-0.5">
                    Generate a report of completed blood requests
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

              {/* Report Period */}
              <div className="space-y-2">
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Report Period
                </span>

                <div className="flex items-center bg-slate-100 rounded-full p-1">
                  {PERIOD_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPeriod(tab.id)}
                      className={`flex-1 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        period === tab.id ? "bg-white text-[#C8102E] shadow-sm" : "text-slate-400 hover:text-slate-500"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {period === "monthly" && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500">Month</label>
                      <select
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all cursor-pointer"
                      >
                        {MONTHS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500">Year</label>
                      <select
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all cursor-pointer"
                      >
                        {YEARS.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {period === "annually" && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-semibold text-slate-500">Reporting Year</label>
                    <div className="relative">
                      <FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none" />
                      <select
                        value={reportingYear}
                        onChange={(e) => setReportingYear(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all cursor-pointer"
                      >
                        {YEARS.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {period === "custom" && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        placeholder="mm/dd/yyyy"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-500">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        placeholder="mm/dd/yyyy"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all"
                      />
                    </div>
                  </div>
                )}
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
                Export
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}