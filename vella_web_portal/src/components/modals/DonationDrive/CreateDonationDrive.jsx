import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { todayManila } from "../../../lib/formatDate";
import {
  FiX,
  FiImage,
  FiPlus,
  FiChevronDown,
  FiCheck,
  FiAlertCircle,
} from "react-icons/fi";

import UploadIcon from "../../../assets/images/Icons/Upload-Icon.png";
import BannerTemplateGalleryModal from "./BannerTemplateGallery";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

const MUNICIPALITIES = ["Boac", "Mogpog", "Sta. Cruz", "Gasan", "Buenavista", "Torrijos"];

const FIELD_CLASS =
  "w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium text-slate-800";

const FIELD_ERROR_CLASS = "border-red-400 ring-1 ring-red-200";

// Masks free-typed digits into "HH:MM" as the person types (e.g. "800" -> "8:00"), so
// start/end time can be entered exactly by keyboard with no native time-picker popup.
const formatTimeInput = (raw) => {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const Label = ({ children, required }) => (
  <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
    {children} {required ? <span className="text-red-500">*</span> : <span className="text-slate-400 font-semibold normal-case">(optional)</span>}
  </label>
);

export default function CreateDonationDriveModal({ isOpen, onClose, onCreate }) {
  const fileInputRef = useRef(null);

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isTemplateGalleryOpen, setIsTemplateGalleryOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [bannerError, setBannerError] = useState("");

  const [title, setTitle] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [startPeriod, setStartPeriod] = useState("AM");
  const [endTime, setEndTime] = useState("");
  const [endPeriod, setEndPeriod] = useState("PM");
  const [maxParticipants, setMaxParticipants] = useState("");
  const [description, setDescription] = useState("");

  const [touched, setTouched] = useState(false);

  if (!isOpen) return null;

  const resetFields = () => {
    setBannerFile(null);
    setBannerPreview(null);
    setSelectedTemplate(null);
    setBannerError("");
    setIsTemplateGalleryOpen(false);
    setTitle("");
    setMunicipality("");
    setVenue("");
    setDate("");
    setStartTime("");
    setStartPeriod("AM");
    setEndTime("");
    setEndPeriod("PM");
    setMaxParticipants("");
    setDescription("");
    setTouched(false);
  };

  const handleClose = () => {
    resetFields();
    onClose();
  };

  const hasBanner = Boolean(bannerPreview || selectedTemplate);

  const isValid =
    hasBanner &&
    title.trim() !== "" &&
    municipality !== "" &&
    venue.trim() !== "" &&
    date !== "" &&
    startTime.trim() !== "" &&
    endTime.trim() !== "" &&
    maxParticipants.trim() !== "";

  const handleFileSelected = (file) => {
    if (!file) return;

    // Reject files larger than 5 MB — only smaller uploads are accepted.
    if (file.size > 5 * 1024 * 1024) {
      setBannerError(
        "This file is too large. Please upload an image that is 5 MB or smaller."
      );
      setSelectedTemplate(null);
      setBannerFile(null);
      setBannerPreview(null);
      return;
    }

    setBannerError("");
    setSelectedTemplate(null);
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelected(file);
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    setBannerFile(null);
    setBannerPreview(null);
    setBannerError("");
    setIsTemplateGalleryOpen(false);
  };

  const handleRemoveBanner = () => {
    setBannerFile(null);
    setBannerPreview(null);
    setSelectedTemplate(null);
    setBannerError("");
  };

  const handleSubmit = async () => {
    if (!isValid) {
      setTouched(true);
      return;
    }

    const newDrive = {
      bannerFile,
      bannerTemplate: selectedTemplate,
      title,
      municipality,
      venue,
      date,
      startTime: `${startTime} ${startPeriod}`,
      endTime: `${endTime} ${endPeriod}`,
      maxParticipants: Number(maxParticipants),
      description,
    };

    if (onCreate) {
      await onCreate(newDrive);
    }

    resetFields();
    onClose();
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative bg-white w-full max-w-[600px] max-h-[90vh] rounded-[28px] shadow-2xl overflow-hidden font-['Google_Sans',_sans-serif] text-slate-700 z-10 flex flex-col"
            >
              {/* Header */}
              <div className="p-6 pb-5 flex items-start justify-between border-b border-slate-100 shrink-0">
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    Create Donation Drive
                  </h2>
                  <p className="text-xs font-medium text-slate-400 mt-1 leading-relaxed">
                    Fill in the details to schedule a new blood donation event.
                  </p>
                </div>

                <button
                  onClick={handleClose}
                  className="p-1 rounded-full text-slate-400 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto">
                {/* Banner Image */}
                <div>
                  <Label required>Banner Image</Label>

                  {hasBanner ? (
                    <div className="relative rounded-2xl overflow-hidden h-40 border border-slate-200">
                      {bannerPreview ? (
                        <img
                          src={bannerPreview}
                          alt="Banner preview"
                          className="w-full h-full object-cover"
                        />
                      ) : selectedTemplate?.image ? (
                        <img
                          src={selectedTemplate.image}
                          alt={selectedTemplate.label}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-white font-bold text-sm"
                          style={{ background: selectedTemplate.gradient }}
                        >
                          {selectedTemplate.label}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleRemoveBanner}
                        className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <FiX className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingOver(true);
                      }}
                      onDragLeave={() => setIsDraggingOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingOver(false);
                        handleDrop(e);
                      }}
                      className={`rounded-2xl border-2 border-dashed py-10 px-6 flex flex-col items-center justify-center text-center transition-colors
                        ${
                          isDraggingOver
                            ? "border-[#C8102E] bg-red-50"
                            : touched && !hasBanner
                            ? "border-red-300 bg-red-50/40"
                            : "border-red-100 bg-red-50/30"
                        }`}
                    >
                      <img
                        src={UploadIcon}
                        alt=""
                        className="w-10 h-10 object-contain"
                      />

                      <p className="text-sm font-bold text-slate-700 mt-3">
                        Choose a file or drag &amp; drop it here
                      </p>

                      <p className="text-[11px] text-slate-400 mt-1">
                        JPG, PNG, or WEBP — 5 MB max, resized automatically
                      </p>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          handleFileSelected(e.target.files?.[0])
                        }
                      />

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-4 px-5 py-2 rounded-full bg-red-100/70 hover:bg-red-100 text-[#C8102E] text-xs font-black uppercase tracking-wide transition-colors cursor-pointer"
                      >
                        Browse File
                      </button>
                    </div>
                  )}

                  {bannerError && (
                    <div className="flex items-start gap-2 px-3.5 py-2.5 mt-3 bg-red-50 border border-red-100 rounded-xl text-xs text-[#C8102E] font-semibold">
                      <FiAlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{bannerError}</span>
                    </div>
                  )}

                  {!hasBanner && (
                    <>
                      <div className="flex items-center gap-3 my-4">
                        <div className="flex-1 h-px bg-slate-100" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          Or
                        </span>
                        <div className="flex-1 h-px bg-slate-100" />
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsTemplateGalleryOpen(true)}
                        className="w-full py-3 rounded-xl border border-[#C8102E] text-[#C8102E] text-sm font-black flex items-center justify-center gap-2 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <FiImage className="w-4 h-4" />
                        Choose Banner Template
                      </button>

                      <p className="text-xs text-slate-400 mt-2 text-center leading-relaxed">
                        No banner available? Choose a template now and replace it
                        anytime before the donation drive starts.
                      </p>
                    </>
                  )}
                </div>

                {/* Title */}
                <div>
                  <Label required>Donation Drive Title</Label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. National Blood Donor Day Donation Drive"
                    className={`${FIELD_CLASS} ${
                      touched && !title.trim() ? FIELD_ERROR_CLASS : ""
                    }`}
                  />
                </div>

                {/* Municipality + Venue */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label required>Municipality</Label>
                    <div className="relative">
                      <select
                        value={municipality}
                        onChange={(e) => setMunicipality(e.target.value)}
                        className={`${FIELD_CLASS} appearance-none cursor-pointer ${
                          touched && !municipality ? FIELD_ERROR_CLASS : ""
                        }`}
                      >
                        <option value="">Select Municipality</option>

                        {MUNICIPALITIES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>

                      <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <Label required>Venue</Label>
                    <input
                      type="text"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="e.g. Municipal Gymnasium"
                      className={`${FIELD_CLASS} ${
                        touched && !venue.trim() ? FIELD_ERROR_CLASS : ""
                      }`}
                    />
                  </div>
                </div>

                {/* Date */}
                <div>
                  <Label required>Date</Label>
                  <input
                    type="date"
                    min={todayManila()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${FIELD_CLASS} ${
                      touched && !date ? FIELD_ERROR_CLASS : ""
                    }`}
                  />
                </div>

                {/* Start / End Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label required>Start Time</Label>
                    <div
                      className={`flex items-center bg-white border rounded-xl overflow-hidden ${
                        touched && !startTime.trim()
                          ? FIELD_ERROR_CLASS
                          : "border-slate-200"
                      }`}
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={5}
                        value={startTime}
                        onChange={(e) =>
                          setStartTime(formatTimeInput(e.target.value))
                        }
                        placeholder="00:00"
                        className="flex-1 min-w-0 px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setStartPeriod((p) => (p === "AM" ? "PM" : "AM"))
                        }
                        className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-[#C8102E] cursor-pointer transition-colors"
                      >
                        {startPeriod}
                      </button>
                    </div>
                  </div>

                  <div>
                    <Label required>End Time</Label>
                    <div
                      className={`flex items-center bg-white border rounded-xl overflow-hidden ${
                        touched && !endTime.trim()
                          ? FIELD_ERROR_CLASS
                          : "border-slate-200"
                      }`}
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={5}
                        value={endTime}
                        onChange={(e) =>
                          setEndTime(formatTimeInput(e.target.value))
                        }
                        placeholder="00:00"
                        className="flex-1 min-w-0 px-4 py-3 text-sm font-medium text-slate-800 placeholder:text-slate-300 focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setEndPeriod((p) => (p === "AM" ? "PM" : "AM"))
                        }
                        className="px-4 py-3 text-sm font-medium text-slate-300 hover:text-[#C8102E] cursor-pointer transition-colors"
                      >
                        {endPeriod}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Max Participants */}
                <div>
                  <Label required>Maximum Participants</Label>
                  <input
                    type="number"
                    min="1"
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(e.target.value)}
                    placeholder="e.g. 50"
                    className={`${FIELD_CLASS} ${
                      touched && !maxParticipants.trim()
                        ? FIELD_ERROR_CLASS
                        : ""
                    }`}
                  />
                </div>

                {/* Description */}
                <div>
                  <Label>Description</Label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the donation drive, its purpose, and any special instructions for participants..."
                    rows={3}
                    className={`${FIELD_CLASS} resize-none`}
                  />
                </div>

                {touched && !isValid && (
                  <p className="text-xs font-semibold text-red-500">
                    Please fill out all required fields, including a banner image.
                  </p>
                )}
              </div>

              {/* Footer */}
              <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  style={{
                    background: RED_GRADIENT,
                    borderRadius: "100px",
                  }}
                  className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiPlus className="text-base" />
                  Create Donation Drive
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <BannerTemplateGalleryModal
        isOpen={isTemplateGalleryOpen}
        onClose={() => setIsTemplateGalleryOpen(false)}
        onSelect={handleSelectTemplate}
        initialSelectedId={selectedTemplate?.id}
      />
    </>
  );
}