import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { todayManila } from "../../../lib/formatDate";
import { FiX, FiImage, FiTrash2, FiCheckCircle, FiAlertCircle, FiLayout } from "react-icons/fi";
import BannerTemplateGalleryModal from "./BannerTemplateGallery";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// Strips non-digits, caps at 4 digits (HHMM), and auto-inserts the colon as you type —
// keeps the free-typed Start/End Time fields from accepting runaway input like "0000000".
const formatTimeInput = (raw) => {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const MONTH_MAP = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };

// The drive objects this modal is fed (see ACTIVE_DRIVES in DonationDrives.jsx) store
// location/date/time as combined display strings, not the separate fields this form
// edits — these parsers translate one into the other so the fields actually pre-fill.
const parseDisplayDate = (str) => {
  const match = String(str || "").match(/^([A-Za-z]{3})\w*\s+(\d{1,2}),\s+(\d{4})$/);
  if (!match) return "";
  const [, mon, day, year] = match;
  const monthNum = MONTH_MAP[mon];
  return monthNum ? `${year}-${monthNum}-${day.padStart(2, "0")}` : "";
};

const parseLocation = (loc) => {
  const parts = String(loc || "").split(" - ");
  return parts.length >= 2
    ? { municipality: parts[0].trim(), venue: parts.slice(1).join(" - ").trim() }
    : { municipality: "", venue: (loc || "").trim() };
};

const parseTimeRange = (timeStr) => {
  const splitTime = (part) => {
    const match = String(part || "").trim().match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
    return match ? { time: match[1], meridiem: match[2].toUpperCase() } : { time: "", meridiem: null };
  };
  const [startPart, endPart] = String(timeStr || "").split(" - ");
  const start = splitTime(startPart);
  const end = splitTime(endPart);
  return {
    startTime: start.time,
    startMeridiem: start.meridiem || "AM",
    endTime: end.time,
    endMeridiem: end.meridiem || "PM",
  };
};

// Builds the form's field shape from a raw drive record — used both for the initial
// state and to re-sync whenever a different drive is opened for editing.
const buildFormFromDrive = (driveData) => ({
  title: driveData?.title || "",
  municipality: driveData?.municipality || "",
  venue: driveData?.venue || "",
  date: driveData?.driveDate || "",
  startTime: driveData?.startTime?.split(" ")[0] || "",
  startMeridiem: driveData?.startTime?.split(" ")[1] || "AM",
  endTime: driveData?.endTime?.split(" ")[0] || "",
  endMeridiem: driveData?.endTime?.split(" ")[1] || "PM",
  maxParticipants: driveData?.targetDonors || "",
  description: driveData?.description || "",
  bannerUrl: driveData?.bannerImage || "",
  bannerFile: null,
});

export default function EditDonationDriveModal({ isOpen, onClose, driveData, onSave }) {
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(() => buildFormFromDrive(driveData));

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(driveData?.bannerImage || driveData?.image || driveData?.bannerUrl || null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isTemplateGalleryOpen, setIsTemplateGalleryOpen] = useState(false);
  const [dimensionError, setDimensionError] = useState("");

  // Re-sync the form every time the modal opens (or a different drive is passed in while
  // it's already open) — without this, the form only ever reflects whichever drive
  // happened to be selected the very first time this component mounted, since it stays
  // mounted (controlled via `isOpen`) rather than remounting per drive.
  useEffect(() => {
    if (!isOpen) return;
    setForm(buildFormFromDrive(driveData));
    setBannerFile(null);
    const existingImage = driveData?.bannerImage || driveData?.image || driveData?.bannerUrl || null;
    setBannerPreview(existingImage);
    setSelectedTemplate(null);
    setIsTemplateGalleryOpen(false);
    setDimensionError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, driveData]);

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleChooseFile = () => fileInputRef.current?.click();

  const resetBanner = () => {
    setBannerFile(null);
    setBannerPreview(null);
    setSelectedTemplate(null);
    setDimensionError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reject files larger than 5 MB — Cloudinary/UI only accepts smaller uploads.
    if (file.size > 5 * 1024 * 1024) {
      setDimensionError(
        "This file is too large. Please upload an image that is 5 MB or smaller."
      );
      setSelectedTemplate(null);
      setBannerFile(null);
      setBannerPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // No dimension restrictions — Cloudinary resizes the banner automatically.
    setDimensionError("");
    setSelectedTemplate(null);
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    setBannerFile(null);
    setBannerPreview(null);
    setDimensionError("");
    setIsTemplateGalleryOpen(false);
  };

  if (!isOpen) return null;

  const isFormValid =
    form.title.trim() &&
    form.municipality.trim() &&
    form.venue.trim() &&
    form.date &&
    form.startTime.trim() &&
    form.endTime.trim() &&
    form.maxParticipants &&
    true;

  const handleSave = () => {
    onSave &&
      onSave({
        ...form,
        driveDate: form.date,
        startTime: `${form.startTime} ${form.startMeridiem}`,
        endTime: `${form.endTime} ${form.endMeridiem}`,
        targetDonors: Number(form.maxParticipants),
        bannerFile,
        bannerUrl: bannerPreview,
        bannerTemplate: selectedTemplate,
      });
  };

  return (
    <>
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-x-hidden">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
      />

      {/* Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-white w-full max-w-[560px] max-h-[92vh] rounded-[28px] shadow-2xl flex flex-col overflow-hidden font-['Google_Sans',_sans-serif]"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4 shrink-0">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Edit Donation Drive</h2>
            <p className="text-xs text-slate-400 mt-1">Update the details of this donation drive.</p>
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
        <div className="px-6 py-5 space-y-5 overflow-y-auto">
          {/* Banner Image */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">
              Banner Image
            </label>

            {bannerPreview || selectedTemplate ? (
              <div className="relative rounded-2xl overflow-hidden border-2 border-dashed border-slate-300 group">
                {bannerPreview ? (
                  <img src={bannerPreview} alt="Banner preview" className="w-full h-48 object-cover" />
                ) : selectedTemplate?.image ? (
                  <img src={selectedTemplate.image} alt={selectedTemplate.label} className="w-full h-48 object-cover" />
                ) : (
                  <div
                    className="w-full h-48 flex items-center justify-center text-white font-bold text-sm"
                    style={{ background: selectedTemplate.gradient }}
                  >
                    {selectedTemplate.label}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={handleChooseFile}
                    className="px-4 py-2 rounded-full bg-white text-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 transition-colors cursor-pointer shadow-md"
                  >
                    <FiImage className="w-3.5 h-3.5" /> Change Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTemplateGalleryOpen(true)}
                    className="px-4 py-2 rounded-full bg-white text-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 transition-colors cursor-pointer shadow-md"
                  >
                    <FiLayout className="w-3.5 h-3.5" /> Banner Template
                  </button>
                  <button
                    type="button"
                    onClick={resetBanner}
                    className="w-9 h-9 rounded-full bg-white text-[#C8102E] flex items-center justify-center hover:bg-red-50 transition-colors cursor-pointer shadow-md shrink-0"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full h-48 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 hover:bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-400 transition-all cursor-pointer">
                <FiImage className="w-7 h-7" />
                <span className="text-xs font-semibold">Add a banner image</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleChooseFile}
                    className="px-4 py-2 rounded-full bg-red-100/70 hover:bg-red-100 text-[#C8102E] text-xs font-black uppercase tracking-wide transition-colors cursor-pointer"
                  >
                    Choose File
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTemplateGalleryOpen(true)}
                    className="px-4 py-2 rounded-full bg-red-100/70 hover:bg-red-100 text-[#C8102E] text-xs font-black uppercase tracking-wide transition-colors cursor-pointer"
                  >
                    Banner Template
                  </button>
                </div>
                <span className="text-[10px] text-slate-400">
                  JPG, PNG, or WEBP — 5 MB max, resized automatically
                </span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelected}
              className="hidden"
            />

            {dimensionError && (
              <div className="flex items-start gap-2 px-3.5 py-2.5 bg-red-50 border border-red-100 rounded-xl text-xs text-[#C8102E] font-semibold">
                <FiAlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{dimensionError}</span>
              </div>
            )}

            {bannerFile && (
              <div className="flex items-center gap-3 px-3.5 py-3 bg-red-50/40 border border-red-100 rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center shrink-0">
                  <FiImage className="w-4 h-4 text-[#C8102E]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 truncate">{bannerFile.name}</span>
                    <button
                      type="button"
                      onClick={resetBanner}
                      className="text-slate-400 hover:text-[#C8102E] transition-colors cursor-pointer shrink-0"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                      <FiCheckCircle className="w-3 h-3" /> New banner selected
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Donation Drive Title <span className="text-[#C8102E]">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={updateField("title")}
              placeholder=""
              className="w-full px-5 py-2.5 border border-slate-200 rounded-full text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/10 focus:border-[#C8102E] transition-all"
            />
          </div>

          {/* Municipality + Venue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Municipality <span className="text-[#C8102E]">*</span>
              </label>
              <select
                value={form.municipality}
                onChange={updateField("municipality")}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-slate-400 transition-colors"
                required
              >
                <option value="">Select municipality</option>
                <option value="Boac">Boac</option>
                <option value="Buenavista">Buenavista</option>
                <option value="Gasan">Gasan</option>
                <option value="Mogpog">Mogpog</option>
                <option value="Santa Cruz">Santa Cruz</option>
                <option value="Torrijos">Torrijos</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Venue <span className="text-[#C8102E]">*</span>
              </label>
              <input
                type="text"
                value={form.venue}
                onChange={updateField("venue")}
                placeholder=""
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/10 focus:border-[#C8102E] transition-all"
              />
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Date <span className="text-[#C8102E]">*</span>
            </label>
            <input
              type="date"
              min={(driveData?.driveDate || "") >= todayManila() ? todayManila() : undefined}
              value={form.date}
              onChange={updateField("date")}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/10 focus:border-[#C8102E] transition-all"
            />
          </div>

          {/* Start/End Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Start Time <span className="text-[#C8102E]">*</span>
              </label>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#C8102E]/10 focus-within:border-[#C8102E]">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={form.startTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, startTime: formatTimeInput(e.target.value) }))}
                  placeholder="00:00"
                  className="flex-1 min-w-0 px-4 py-2.5 text-sm placeholder:text-slate-400 focus:outline-none"
                />
                <select
                  value={form.startMeridiem}
                  onChange={updateField("startMeridiem")}
                  className="px-3 py-2.5 text-sm text-slate-500 font-semibold bg-slate-50 border-l border-slate-200 focus:outline-none cursor-pointer"
                >
                  <option>AM</option>
                  <option>PM</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                End Time <span className="text-[#C8102E]">*</span>
              </label>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#C8102E]/10 focus-within:border-[#C8102E]">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={form.endTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, endTime: formatTimeInput(e.target.value) }))}
                  placeholder="00:00"
                  className="flex-1 min-w-0 px-4 py-2.5 text-sm placeholder:text-slate-400 focus:outline-none"
                />
                <select
                  value={form.endMeridiem}
                  onChange={updateField("endMeridiem")}
                  className="px-3 py-2.5 text-sm text-slate-500 font-semibold bg-slate-50 border-l border-slate-200 focus:outline-none cursor-pointer"
                >
                  <option>AM</option>
                  <option>PM</option>
                </select>
              </div>
            </div>
          </div>

          {/* Max Participants */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Maximum Participants <span className="text-[#C8102E]">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={form.maxParticipants}
              onChange={updateField("maxParticipants")}
              placeholder=""
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/10 focus:border-[#C8102E] transition-all"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Description <span className="text-slate-400 font-medium">(optional)</span>
            </label>
            <textarea
              value={form.description}
              onChange={updateField("description")}
              rows={3}
              placeholder="Describe the donation drive, its purpose, and any special instructions for participants..."
              className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/10 focus:border-[#C8102E] transition-all resize-none"
            />
          </div>
        </div>

        <div className="border-t border-slate-100" />

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-xs font-bold rounded-full transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isFormValid}
            style={isFormValid ? { background: RED_GRADIENT } : undefined}
            className={`px-5 py-2 text-xs font-bold rounded-full shadow-md transition-all whitespace-nowrap ${
              isFormValid ? "text-white hover:opacity-95 cursor-pointer" : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
          >
            Save Changes
          </button>
        </div>
      </motion.div>
    </div>

    <BannerTemplateGalleryModal
      isOpen={isTemplateGalleryOpen}
      onClose={() => setIsTemplateGalleryOpen(false)}
      onSelect={handleSelectTemplate}
      initialSelectedId={selectedTemplate?.id}
    />
    </>
  );
}