import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FiX, FiUser, FiCalendar, FiPhone, FiXCircle, FiInfo } from "react-icons/fi";
import api from "../../../services/api";
import { titleCase } from "../../../lib/exportUtils";

// --- LOCAL CUSTOM ICON IMPORTS FROM ICONS FOLDER ---
import CrossProfileIcon from "../../../assets/images/Icons/CrossProfile-Icon.png";
import EditIcon from "../../../assets/images/Icons/Edit-Icon.png";
import RegisteredIcon from "../../../assets/images/Icons/Registered-Icon.png";
import MobileRegistrationIcon from "../../../assets/images/Icons/MobileRegistration-Icon.png";
import GenderIcon from "../../../assets/images/Icons/Gender-Icon.png";
import BrgyIcon from "../../../assets/images/Icons/Brngy-Icon.png";
import MunicipalityIcon from "../../../assets/images/Icons/Municipality-Icon.png";
import RegionIcon from "../../../assets/images/Icons/Region-Icon.png";
import LocationIcon from "../../../assets/images/Icons/Location-Icon.png";

// --- PLAIN READ-ONLY FIELD (icon beside label, value below) ---
const DataField = ({ label, icon: Icon, iconSrc, value, isBadge, badgeClass, italic }) => (
  <div className="space-y-1.5">
    <div className="flex items-center gap-1.5 select-none">
      {Icon && <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
      {iconSrc && (
        <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain shrink-0 opacity-70" />
      )}
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        {label}
      </span>
    </div>
    {isBadge ? (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${badgeClass}`}
      >
        {value}
      </span>
    ) : (
      <span
        className={`text-sm font-semibold tracking-tight break-words block ${
          italic ? "italic text-slate-400 font-medium" : "text-slate-800"
        }`}
      >
        {value || "—"}
      </span>
    )}
  </div>
);

// --- SECTION HEADER (accent bar + title, no card wrapper) ---
const SectionHeader = ({ title }) => (
  <div className="flex items-center gap-2 select-none">
    <div className="w-[3px] h-3.5 bg-[#C8102E] rounded-full" />
    <h4 className="text-base font-black text-slate-800 tracking-tight">{title}</h4>
  </div>
);

// --- CORRECTION DETAILS STATUS CARD ---
const StatusCard = ({ label, value, iconSrc, Icon, highlighted }) => (
  <div
    className={`rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border ${
      highlighted ? "bg-red-50/70 border-red-100" : "bg-slate-50/70 border-slate-100"
    }`}
  >
    <span
      className={`text-[9px] font-black uppercase tracking-widest block select-none ${
        highlighted ? "text-[#C8102E]" : "text-slate-400"
      }`}
    >
      {label}
    </span>
    <div className="flex items-center">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
          highlighted
            ? "bg-red-100/70 text-[#C8102E] border-red-200"
            : "bg-emerald-50 text-[#22C55E] border-emerald-100"
        }`}
      >
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {iconSrc && <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain" />}
        {value}
      </span>
    </div>
  </div>
);

// --- DONOR TYPE BADGE COLOR MAP (mirrors the table's getTypeBadgeStyles) ---
const getTypeBadgeStyles = (type) => {
  switch (type) {
    case "Regular":
      return "bg-emerald-50 text-emerald-600 border-emerald-100";
    case "Occasional":
      return "bg-purple-50 text-purple-600 border-purple-100";
    case "First Time":
      return "bg-blue-50 text-blue-600 border-blue-100";
    default:
      return "bg-gray-50 text-gray-600 border-gray-100";
  }
};

export default function ViewRejectedDonorModal({ isOpen, onClose, donorData, onEditInformation }) {
  if (!isOpen || !donorData) return null;
  const {
    name,
    photo,
    bloodType,
    donorType,
    lastDonation,
    dob,
    gender,
    mobile,
    region,
    province,
    municipality,
    barangay,
    accountStatus,
    registrationType,
    dateRejected,
    reason,
    verifiedByName,
  } = donorData;

  const displayRejectedBy = verifiedByName || "—";

  const bloodTypeLabel =
    bloodType === "not_available" ? "Not Available" : bloodType;

  const safeFullName = name || "Unnamed Donor";

  const nameParts = safeFullName.trim().split(/\s+/);
  const initials =
    donorData.initial ||
    (nameParts.length > 1
      ? `${nameParts[0].charAt(0)}${nameParts[nameParts.length - 1].charAt(0)}`.toUpperCase()
      : safeFullName.slice(0, 2).toUpperCase());

  const noPreviousDonation = !lastDonation || lastDonation.toLowerCase().includes("no previous");
  const displayDonorType = {
    first_time: "First Time",
    occasional: "Occasional",
    regular: "Regular",
  }[donorType] || donorType || "—";

  const registrationSource =
  registrationType === "app"
    ? "Mobile Registration"
    : registrationType === "manual"
      ? "Manual Entry"
      : registrationType === "migrated"
        ? "Migrated"
        : "—";

  const displayAccountStatus = titleCase(accountStatus);

  const displayGender = titleCase(gender);
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-x-hidden">
      {/* Backdrop Blur Overlays */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
      />

      {/* Main Dialog View Window */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-white w-full max-w-[840px] h-[92vh] md:h-[650px] rounded-[24px] shadow-2xl flex flex-col overflow-hidden font-['Google_Sans',_sans-serif]"
      >
        {/* --- HEADER UPPER CONTAINER --- */}
        <div className="relative shrink-0 select-none overflow-hidden bg-gradient-to-br from-[#FCE1E4] via-[#FEF3F4] to-white">
          {/* Decorative soft circles */}
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#F3AEBB]/25" />
          <div className="pointer-events-none absolute top-6 right-24 w-28 h-28 rounded-full bg-[#F3AEBB]/30" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/80 hover:bg-white text-slate-400 hover:text-slate-600 transition-all cursor-pointer z-30"
          >
            <FiX className="w-4 h-4" />
          </button>

          {/* Profile row */}
          <div className="relative z-20 px-6 pt-7 pb-7 flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="w-[76px] h-[76px] rounded-full overflow-hidden border-[3px] border-white shadow-md bg-[#870013] flex items-center justify-center">
                {photo ? (
                  <img src={photo} alt={safeFullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black text-white">{initials}</span>
                )}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#C8102E] border-2 border-white flex items-center justify-center shadow-xs">
                <img src={CrossProfileIcon} alt="Rejected" className="w-full h-full object-contain rounded-full" />
              </div>
            </div>

            <div className="pt-1.5 space-y-2.5">
              <div>
                <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-none">
                  {safeFullName}
                </h2>
                <p className="text-xs font-medium text-slate-400 mt-1.5">
                  Rejected on {dateRejected || "—"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full bg-red-100/70 text-[#C8102E] border border-red-200">
                <FiXCircle className="w-3.5 h-3.5" />
                Needs Correction
              </span>
            </div>
          </div>
        </div>

        {/* --- MAIN BODY SCROLL AREA CONTAINER --- */}
        <div className="flex-1 overflow-y-auto p-6 bg-white space-y-6">
          {/* --- CORRECTION DETAILS --- */}
          <div className="space-y-3.5">
            <SectionHeader title="Correction Details" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatusCard label="Donor Status" value="Rejected" Icon={FiXCircle} highlighted />
              <StatusCard label="Account Status" value={displayAccountStatus} iconSrc={RegisteredIcon} />
              <StatusCard label="Registration Source" value={registrationSource} iconSrc={MobileRegistrationIcon} />
              <div className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border bg-slate-50/70 border-slate-100">
                <span className="text-[9px] font-black uppercase tracking-widest block select-none text-slate-400">
                  Date Rejected
                </span>
                <span className="text-sm font-bold text-slate-700">{dateRejected}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- PERSONAL INFORMATION --- */}
          <div className="space-y-4">
            <SectionHeader title="Personal Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
              <DataField label="Full Name" icon={FiUser} value={safeFullName} />
              <DataField label="Date of Birth" icon={FiCalendar} value={dob} />
              <DataField label="Gender" iconSrc={GenderIcon} value={displayGender} />
              <DataField label="Mobile Number" icon={FiPhone} value={mobile} />
              <DataField label="Region" iconSrc={RegionIcon} value={region} />
              <DataField label="Province" iconSrc={LocationIcon} value={province} />
              <DataField label="Municipality" iconSrc={MunicipalityIcon} value={municipality} />
              <DataField label="Barangay" iconSrc={BrgyIcon} value={barangay} />
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- DONOR INFORMATION --- */}
          <div className="space-y-4">
            <SectionHeader title="Donor Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
              <DataField
                label="Blood Type"
                value={bloodTypeLabel}
                isBadge
                badgeClass="bg-red-50 text-[#C8102E] border-red-100"
              />
              <DataField
                label="Donor Type"
                value={displayDonorType}
                isBadge
                badgeClass={getTypeBadgeStyles(displayDonorType)}
              />
              <DataField label="Last Donation Date" value={lastDonation} italic={noPreviousDonation} />
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- REJECTION DETAILS --- */}
          <div className="space-y-3.5">
            <SectionHeader title="Rejection Details" />

            <div className="border border-red-100 bg-red-50/40 rounded-2xl p-5 space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black text-[#C8102E] uppercase tracking-widest">
                  <FiXCircle className="w-3.5 h-3.5" />
                  Reason for Rejection
                </span>
                <p className="text-sm font-bold text-slate-800 mt-1.5">{reason}</p>
              </div>

              <div className="border-t border-red-100/80 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Rejected By
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{displayRejectedBy}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Date Rejected
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{dateRejected}</span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-400 font-medium">
              <FiInfo className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-300" />
              <p>
                Donor information may be corrected either by the donor through the VELLA mobile
                application or by an authorized administrator after verifying the updated
                information.
              </p>
            </div>
          </div>
        </div>

        {/* --- ACTION FOOTER PANEL --- */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100 shrink-0 select-none">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-3xs"
          >
            Close
          </button>

          <button
            type="button"
            onClick={() => onEditInformation && onEditInformation(donorData)}
            style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
            className="px-5 py-2 hover:opacity-95 text-white text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-2"
          >
            <img src={EditIcon} alt="" className="w-3.5 h-3.5 object-contain" />
            <span>Edit Information</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}