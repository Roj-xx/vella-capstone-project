import React from "react";
import { motion } from "framer-motion";
import { FiX, FiUser, FiCalendar, FiPhone, FiInfo } from "react-icons/fi";
import { titleCase } from "../../../lib/exportUtils";

// --- LOCAL CUSTOM ICON IMPORTS FROM ICONS FOLDER ---
import IncompleteProfileIcon from "../../../assets/images/Icons/IncompleteProfile-Icon.png";
import IncompleteWarningIcon from "../../../assets/images/Icons/IncompleteWarning.png";
import EditIcon from "../../../assets/images/Icons/Edit-Icon.png";
import CrossBrownIcon from "../../../assets/images/Icons/CrossBrown-Icon.png";
import RegisteredIcon from "../../../assets/images/Icons/Registered-Icon.png";
import MobileRegistrationIcon from "../../../assets/images/Icons/MobileRegistration-Icon.png";
import GenderIcon from "../../../assets/images/Icons/Gender-Icon.png";
import BrgyIcon from "../../../assets/images/Icons/Brngy-Icon.png";
import MunicipalityIcon from "../../../assets/images/Icons/Municipality-Icon.png";
import RegionIcon from "../../../assets/images/Icons/Region-Icon.png";
import LocationIcon from "../../../assets/images/Icons/Location-Icon.png";

// --- PLAIN READ-ONLY FIELD (icon beside label, value below) ---
const DataField = ({ label, icon: Icon, iconSrc, value }) => (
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
    <span className="text-sm font-semibold text-slate-800 tracking-tight break-words block">
      {value || "—"}
    </span>
  </div>
);

// --- SECTION HEADER (accent bar + title, no card wrapper) ---
const SectionHeader = ({ title }) => (
  <div className="flex items-center gap-2 select-none">
    <div className="w-[3px] h-3.5 bg-[#F59E0B] rounded-full" />
    <h4 className="text-base font-black text-slate-800 tracking-tight">{title}</h4>
  </div>
);

// --- PROFILE DETAILS STATUS CARD ---
const StatusCard = ({ label, value, iconSrc, highlighted }) => (
  <div
    className={`rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border ${
      highlighted ? "bg-amber-50/60 border-amber-100" : "bg-slate-50/70 border-slate-100"
    }`}
  >
    <span
      className={`text-[9px] font-black uppercase tracking-widest block select-none ${
        highlighted ? "text-amber-500" : "text-slate-400"
      }`}
    >
      {label}
    </span>
    <div className="flex items-center">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
          highlighted
            ? "bg-amber-100/70 text-amber-600 border-amber-200"
            : "bg-emerald-50 text-[#22C55E] border-emerald-100"
        }`}
      >
        {iconSrc && <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain" />}
        {value}
      </span>
    </div>
  </div>
);

export default function ViewIncompleteDonorModal({ isOpen, onClose, donorData, onCompleteProfile }) {
  if (!isOpen || !donorData) return null;
  const {
    fullName = donorData.name || "—",
    dob = "—",
    gender = "—",
    mobile = "—",
    region = "—",
    province = "—",
    municipality = "—",
    barangay = "—",
    accountStatus = "—",
    registrationSource = "—",
    registrationType = "—",
    dateAdded = null,
    donorStatus = "incomplete",

    missingFields = [
      { label: "Blood Type" },
      { label: "Donor Type" },
      { label: "Last Donation Date", optional: true },
    ],
  } = donorData;
  
  const registeredDate =
    donorData.createdAt?._seconds
      ? new Date(donorData.createdAt._seconds * 1000)
      : donorData.createdAt
        ? new Date(donorData.createdAt)
        : null;

  const registeredOn = registeredDate
    ? registeredDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  const dateRegistered = registeredDate
    ? registeredDate.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

  const registrationSourceFallback =
    registrationType === "mobile" || registrationType === "app"
      ? "Mobile Registration"
      : registrationType === "manual"
      ? "Manual Entry"
      : registrationType === "migrated"
      ? "Migrated"
      : registrationType || "—";

  const displayRegistrationSource =
    registrationSource && registrationSource !== "—"
      ? registrationSource
      : registrationSourceFallback;

  const nameParts = fullName.trim().split(/\s+/);

  const initials =
    donorData.initial ||
    (nameParts.length > 1
      ? `${nameParts[0].charAt(0)}${nameParts[nameParts.length - 1].charAt(0)}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase());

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
        <div className="relative shrink-0 select-none overflow-hidden bg-gradient-to-br from-[#FDEBCB] via-[#FFF8EC] to-white">
          {/* Decorative soft circles */}
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#F7CE8A]/25" />
          <div className="pointer-events-none absolute top-6 right-24 w-28 h-28 rounded-full bg-[#F7CE8A]/30" />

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
                <span className="text-2xl font-black text-white">{initials}</span>
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-xs">
                <img src={IncompleteProfileIcon} alt="Incomplete" className="w-full h-full object-contain rounded-full" />
              </div>
            </div>

            <div className="pt-1.5 space-y-2.5">
              <div>
                <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-none">
                  {fullName}
                </h2>
                <p className="text-xs font-medium text-slate-400 mt-1.5">
                  Registered on {registeredOn}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full bg-amber-100/70 text-amber-600 border border-amber-200">
                <img src={IncompleteWarningIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                Incomplete Profile
              </span>
            </div>
          </div>
        </div>

        {/* --- MAIN BODY SCROLL AREA CONTAINER --- */}
        <div className="flex-1 overflow-y-auto p-6 bg-white space-y-6">
          {/* --- PROFILE DETAILS --- */}
          <div className="space-y-3.5">
            <SectionHeader title="Profile Details" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatusCard label="Donor Status" value="Incomplete" iconSrc={IncompleteWarningIcon} highlighted />
              <StatusCard label="Account Status" value={titleCase(accountStatus)} iconSrc={RegisteredIcon} />
              <StatusCard label="Registration Source" value={displayRegistrationSource} iconSrc={MobileRegistrationIcon} />
              <div className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border bg-slate-50/70 border-slate-100">
                <span className="text-[9px] font-black uppercase tracking-widest block select-none text-slate-400">
                  Date Registered
                </span>
                <span className="text-sm font-bold text-slate-700">{dateRegistered}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- PERSONAL INFORMATION --- */}
          <div className="space-y-4">
            <SectionHeader title="Personal Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
              <DataField label="Full Name" icon={FiUser} value={fullName} />
              <DataField label="Date of Birth" icon={FiCalendar} value={dob} />
              <DataField label="Gender" iconSrc={GenderIcon} value={titleCase(gender)} />
              <DataField label="Mobile Number" icon={FiPhone} value={mobile} />
              <DataField label="Region" iconSrc={RegionIcon} value={region} />
              <DataField label="Province" iconSrc={LocationIcon} value={province} />
              <DataField label="Municipality" iconSrc={MunicipalityIcon} value={municipality} />
              <DataField label="Barangay" iconSrc={BrgyIcon} value={barangay} />
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- MISSING DONOR INFORMATION --- */}
          <div className="space-y-3.5">
            <SectionHeader title="Missing Donor Information" />
            <div className="border border-amber-200 bg-amber-50/40 rounded-2xl p-5">
              <p className="text-sm font-bold text-[#C8102E] mb-3">
                The following required information has not been provided yet:
              </p>
              <div className="space-y-2.5">
                {missingFields.map((field) => (
                  <div key={field.label} className="flex items-center gap-2.5">
                    <img src={CrossBrownIcon} alt="" className="w-4 h-4 object-contain shrink-0" />
                    <span className="text-sm font-bold text-slate-700">
                      {field.label}
                      {field.optional && (
                        <span className="text-slate-400 font-medium"> (Optional)</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-amber-200/70 mt-4 pt-3.5 flex items-start gap-2">
                <FiInfo className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#C8102E]" />
                <p className="text-xs font-semibold text-[#C8102E]">
                  The donor profile must be completed before the account can proceed to
                  verification.
                </p>
              </div>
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
            onClick={() => {
    if (onCompleteProfile) {
        onCompleteProfile(donorData);
    }
}}
            style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
            className="px-5 py-2 hover:opacity-95 text-white text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-2"
          >
            <img src={EditIcon} alt="" className="w-3.5 h-3.5 object-contain" />
            <span>Complete Profile</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}