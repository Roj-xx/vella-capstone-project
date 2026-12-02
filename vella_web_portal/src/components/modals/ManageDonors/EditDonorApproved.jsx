import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiCheck,
  FiUser,
  FiUserX,
  FiUserCheck,
  FiCalendar,
  FiPhone,
  FiClock,
  FiFileText,
  FiCheckCircle,
  FiLogIn,
  FiEdit3,
  
  FiChevronDown,
  FiInfo,
} from "react-icons/fi";
import {
  regions,
  provinces,
  cities,
  barangays,
} from "../../../services/phAddress";

import {
  buildFullName,
  NAME_SUFFIXES,
} from "../../../lib/nameUtil";

// --- LOCAL CUSTOM ICON IMPORTS FROM ICONS FOLDER ---
import Member from "../../../assets/images/Icons/MemberSince-Icon.png";
import TotDonations from "../../../assets/images/Icons/TotalDonations-Icon.png";
import DrivesJoined from "../../../assets/images/Icons/DrivesJoined-Icon.png";
import ReqResponded from "../../../assets/images/Icons/RequestsResponded-Icon.png";
import Verified from "../../../assets/images/Icons/Verified-Icon.png";
import BloodIcon from "../../../assets/images/Icons/Blood-Icon.png";
import GenderIcon from "../../../assets/images/Icons/Gender-Icon.png";
import BrgyIcon from "../../../assets/images/Icons/Brngy-Icon.png";
import MunicipalityIcon from "../../../assets/images/Icons/Municipality-Icon.png";
import RegionIcon from "../../../assets/images/Icons/Region-Icon.png";
import LocationIcon from "../../../assets/images/Icons/Location-Icon.png";

// --- STATUS -> ICON/COLOR LOOKUP FOR ACCOUNT & REGISTRATION CARDS (READ-ONLY) ---
const STATUS_CONFIG = {
  Verified: { icon: FiCheckCircle, bgClass: "bg-emerald-50 text-[#22C55E] border-emerald-100" },
  Pending: { icon: FiClock, bgClass: "bg-amber-50 text-[#F59E0B] border-amber-100" },
  Registered: { icon: FiUser, bgClass: "bg-emerald-50 text-[#22C55E] border-emerald-100" },
  "No Account": { icon: FiUserX, bgClass: "bg-slate-100 text-slate-500 border-slate-200" },
  "Mobile Registration": { icon: FiLogIn, bgClass: "bg-emerald-50 text-[#22C55E] border-emerald-100" },
  "Manual Entry": { icon: FiEdit3, bgClass: "bg-red-50 text-[#C8102E] border-red-100" },
  "Linked": { icon: FiUserCheck, bgClass: "bg-blue-50 text-[#1D6FE0] border-blue-100" },
  "Imported": { icon: FiUserCheck, bgClass: "bg-violet-50 text-violet-600 border-violet-100" },
};

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-", "not_available"];
const DONOR_TYPES = ["Regular", "Occasional", "First Time"];

// --- EDITABLE INPUT FIELD (Personal Information / Donor Details) ---
const EditableField = ({ label, icon: Icon, iconSrc, value, onChange, type = "text", placeholder }) => (
  <div className="space-y-1.5">
    <div className="flex items-center gap-1.5 select-none">
      {Icon && <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
      {iconSrc && (
        <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain shrink-0 opacity-70" />
      )}
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
    </div>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15 focus:border-[#C8102E]/40 transition-colors"
    />
  </div>
);

// --- EDITABLE SELECT FIELD (Blood Type / Donor Type) ---
const EditableSelectField = ({ label, value, onChange, options }) => (
  <div className="space-y-1.5">
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block select-none">
      {label}
    </span>
    <select
      value={value}
      onChange={onChange}
      className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C8102E]/15 focus:border-[#C8102E]/40 transition-colors cursor-pointer"
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

// --- READ-ONLY FIELD (auto-computed values the person can't edit here) ---
const ReadOnlyField = ({ label, icon: Icon, value, isBadge, badgeClass }) => (
  <div className="space-y-1.5">
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block select-none">
      {label}
    </span>
    {isBadge ? (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${badgeClass}`}
      >
        {value}
      </span>
    ) : (
      <div className="flex items-center gap-1.5 min-h-[20px]">
        {Icon && <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
        <span className="text-sm font-semibold text-slate-500 tracking-tight break-words">
          {value || "—"}
        </span>
      </div>
    )}
  </div>
);

// --- REUSABLE SECTION WRAPPER ---
const InfoSection = ({ title, children }) => (
  <div className="space-y-4 bg-white border border-slate-100 rounded-2xl p-5 shadow-2xs">
    <div className="flex items-center gap-2 border-b border-slate-100/80 pb-3 select-none">
      <div className="w-[3px] h-3.5 bg-[#C8102E] rounded-full" />
      <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">{title}</h4>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">{children}</div>
  </div>
);

// --- REUSABLE SYSTEM PROFILE METADATA CARDS (READ-ONLY) ---
const SystemCard = ({ label, value }) => {
  const config = STATUS_CONFIG[value] || {
    icon: null,
    bgClass: "bg-slate-100 text-slate-600 border-slate-200",
  };
  const Icon = config.icon;
  return (
    <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 flex flex-col justify-between gap-2.5">
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block select-none">
        {label}
      </span>
      <div className="flex items-center">
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${config.bgClass}`}
        >
          {Icon && <Icon className="w-3 h-3" />}
          {value}
        </span>
      </div>
    </div>
  );
};

// --- HEADER STAT ITEM ---
const HeaderStat = ({ icon, value, label, showDivider }) => (
  <div className="flex items-center gap-3 relative pr-6">
    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-slate-100 shadow-2xs p-2 shrink-0">
      <img src={icon} alt={label} className="w-full h-full object-contain" />
    </div>
    <div>
      <span className="block text-lg font-black text-slate-900 tracking-tight leading-none">
        {value}
      </span>
      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1 whitespace-nowrap">
        {label}
      </span>
    </div>
    {showDivider && (
      <div className="h-9 w-[1px] bg-slate-900/[0.06] absolute right-0 top-1/2 -translate-y-1/2 hidden sm:block" />
    )}
  </div>
);

const toInputDate = (value) => {
  if (!value) return "";

  if (
    typeof value === "object" &&
    value !== null &&
    value._seconds !== undefined
  ) {
    const date = new Date(value._seconds * 1000);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toISOString().split("T")[0];
  }

  // Already in YYYY-MM-DD format
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return value;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().split("T")[0];
};

const formatDate = (value) => {
  if (!value) return null;

  let date;

  if (
    typeof value === "object" &&
    value !== null &&
    value._seconds !== undefined
  ) {
    date = new Date(value._seconds * 1000);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function CustomSelect({ value, onChange, options, placeholder, disabled = false, hasError = false }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((opt) => opt.value === value);

  return (
    <div
      tabIndex={0}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      className="relative outline-none"
    >
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm text-left flex items-center justify-between gap-2 transition-all font-medium
          ${disabled ? "bg-slate-50 opacity-60 cursor-not-allowed text-slate-400" : "cursor-pointer text-slate-700 hover:bg-slate-50/60"}
          ${hasError ? "border-red-400 ring-1 ring-red-200" : open ? "border-[#870013] ring-2 ring-[#870013]/5" : "border-slate-200"}`}
      >
        <span className={`truncate ${selected ? "" : "text-slate-400"}`}>{selected ? selected.label : placeholder}</span>
        <FiChevronDown className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute left-0 right-0 bottom-full mb-1.5 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-1.5"
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400 font-medium">No options available</div>
            ) : (
              options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-left text-sm font-medium transition-colors cursor-pointer
                    ${value === opt.value ? "bg-red-50 text-[#870013] font-semibold" : "hover:bg-slate-50 text-slate-600"}`}
                >
                  {opt.label}
                </button>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function EditDonorModal({ isOpen, onClose, donorData, onSave }) {
  const [activeTab, setActiveTab] = useState("overview");
  
  // --- Philippine Address Selection ---
  const [allRegions, setAllRegions] = useState([]);
  const [allProvinces, setAllProvinces] = useState([]);
  const [allMunicipalities, setAllMunicipalities] = useState([]);
  const [allBarangays, setAllBarangays] = useState([]);

  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedProvince, setSelectedProvince] = useState("");
  const [selectedMunicipality, setSelectedMunicipality] = useState("");
  const [selectedBarangay, setSelectedBarangay] = useState("");

  const [regionName, setRegionName] = useState("");
  const [provinceName, setProvinceName] = useState("");
  const [municipalityName, setMunicipalityName] = useState("");
  const [barangayName, setBarangayName] = useState("");

  const eligibilityBadgeClass = (val) =>
    val === "Eligible"
      ? "bg-emerald-50 text-[#22C55E] border-emerald-100"
      : "bg-amber-50 text-[#F59E0B] border-amber-100";

  const [form, setForm] = useState(() => {
    const nameParts = {
      firstName: donorData?.firstName || "",
      lastName: donorData?.lastName || "",
      middleName: donorData?.middleName || "",
      nameSuffix: donorData?.nameSuffix || "",
    };

    return {
      firstName: nameParts.firstName,
      lastName: nameParts.lastName,
      middleName: nameParts.middleName,
      nameSuffix: nameParts.nameSuffix || "",

      dob:
        toInputDate(
          donorData?.dateOfBirth ||
          donorData?.dob
        ),

      gender:
        donorData?.gender === "male"
          ? "Male"
          : donorData?.gender === "female"
            ? "Female"
            : donorData?.gender === "prefer_not_to_say"
              ? "Prefer Not to Say"
              : "",

      mobile:
        donorData?.mobileNumber ||
        donorData?.mobile ||
        "",

      region:
        donorData?.region || "",

      province:
        donorData?.province || "",

      municipality:
        donorData?.municipality ||
        donorData?.address ||
        "",

      barangay:
        donorData?.barangay || "",

      bloodType:
        donorData?.bloodType ||
        BLOOD_TYPES[0],

      donorType:
        donorData?.donorType ||
        donorData?.type ||
        DONOR_TYPES[0],

      lastDonation:
        toInputDate(
          donorData?.lastDonationDate ||
          donorData?.lastDonation
        ),
    };
  });

  useEffect(() => {
    if (!isOpen) return;

    regions().then((data) => {
      setAllRegions(data);
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !donorData || !allRegions.length) return;

    // Case-insensitive match so the saved address is retained in the
    // dropdowns even if casing differs from the canonical dataset.
    const matchByName = (options, getLabel, savedValue) =>
      options.find(
        (opt) =>
          String(getLabel(opt) || "")
            .trim()
            .toLowerCase() ===
          String(savedValue || "")
            .trim()
            .toLowerCase()
      );

    const loadExistingLocation = async () => {
      const region = matchByName(
        allRegions,
        (r) => r.region_name,
        donorData.region
      );

      if (!region) return;

      setSelectedRegion(region.region_code);
      setRegionName(region.region_name);

      const provinceList = await provinces(
        region.region_code
      );

      setAllProvinces(provinceList);

      const province = matchByName(
        provinceList,
        (p) => p.province_name,
        donorData.province
      );

      if (!province) return;

      setSelectedProvince(province.province_code);
      setProvinceName(province.province_name);

      const municipalityList = await cities(
        province.province_code
      );

      setAllMunicipalities(municipalityList);

      const municipality = matchByName(
        municipalityList,
        (m) => m.city_name,
        donorData.municipality
      );

      if (!municipality) return;

      setSelectedMunicipality(municipality.city_code);
      setMunicipalityName(municipality.city_name);

      const barangayList = await barangays(
        municipality.city_code
      );

      setAllBarangays(barangayList);

      const barangay = matchByName(
        barangayList,
        (b) => b.brgy_name,
        donorData.barangay
      );

      if (!barangay) return;

      setSelectedBarangay(barangay.brgy_code);
      setBarangayName(barangay.brgy_name);
    };

    loadExistingLocation();
  }, [
    isOpen,
    donorData,
    allRegions,
  ]);

  useEffect(() => {
    if (!donorData) return;

    const nameParts = {
      firstName: donorData.firstName || "",
      lastName: donorData.lastName || "",
      middleName: donorData.middleName || "",
      nameSuffix: donorData.nameSuffix || "",
    };

    setForm({
      firstName: nameParts.firstName,
      lastName: nameParts.lastName,
      middleName: nameParts.middleName,
      nameSuffix: nameParts.nameSuffix || "",

      dob:
        toInputDate(
          donorData.dateOfBirth ||
          donorData.dob
        ),

      gender:
        donorData?.gender === "male"
          ? "Male"
          : donorData?.gender === "female"
            ? "Female"
            : donorData?.gender === "prefer_not_to_say"
              ? "Prefer Not to Say"
              : "",

      mobile:
        donorData.mobileNumber ||
        donorData.mobile ||
        "",

      region:
        donorData.region || "",

      province:
        donorData.province || "",

      municipality:
        donorData.municipality ||
        donorData.address ||
        "",

      barangay:
        donorData.barangay || "",

      bloodType:
        donorData.bloodType ||
        BLOOD_TYPES[0],

      donorType:
        donorData.donorType === "regular"
          ? "Regular"
          : donorData.donorType === "occasional"
            ? "Occasional"
            : donorData.donorType === "first_time"
              ? "First Time"
              : donorData.type || DONOR_TYPES[0],

      lastDonation:
        toInputDate(
          donorData.lastDonationDate ||
          donorData.lastDonation
        ),
    });
  }, [donorData]);

    // --- Region Selection ---
  const handleRegionChange = (regionCode) => {
    setSelectedRegion(regionCode);

    setSelectedProvince("");
    setSelectedMunicipality("");
    setSelectedBarangay("");

    setAllProvinces([]);
    setAllMunicipalities([]);
    setAllBarangays([]);

    const match = allRegions.find(
      (region) => region.region_code === regionCode
    );

    setRegionName(
      match ? match.region_name : ""
    );

    provinces(regionCode).then((data) => {
      setAllProvinces(data);
    });
  };

  // --- Province Selection ---
  const handleProvinceChange = (provinceCode) => {
    setSelectedProvince(provinceCode);

    setSelectedMunicipality("");
    setSelectedBarangay("");

    setAllMunicipalities([]);
    setAllBarangays([]);

    const match = allProvinces.find(
      (province) =>
        province.province_code === provinceCode
    );

    setProvinceName(
      match ? match.province_name : ""
    );

    cities(provinceCode).then((data) => {
      setAllMunicipalities(data);
    });
  };

  // --- Municipality Selection ---
  const handleMunicipalityChange = (municipalityCode) => {
    setSelectedMunicipality(municipalityCode);

    setSelectedBarangay("");
    setAllBarangays([]);

    const match = allMunicipalities.find(
      (municipality) =>
        municipality.city_code === municipalityCode
    );

    setMunicipalityName(
      match ? match.city_name : ""
    );

    barangays(municipalityCode).then((data) => {
      setAllBarangays(data);
    });
  };

  // --- Barangay Selection ---
  const handleBarangayChange = (barangayCode) => {
    setSelectedBarangay(barangayCode);

    const match = allBarangays.find(
      (barangay) =>
        barangay.brgy_code === barangayCode
    );

    setBarangayName(
      match ? match.brgy_name : ""
    );
  };
  
  if (!isOpen || !donorData) return null;

  const {
    photoUrl = "",
    donorId = "—",
    totalDonations = null,
    drivesJoined = 0,
    requestsResponded = 0,
    createdAt = null,
    nextEligible = "—",
    donorEligibilityStatus = "—",
    donorStatus = "—",
    accountStatus = "—",
    registrationType = null,
    dateAdded = null,
  } = donorData;

  const registrationSource =
    registrationType === "manual"
      ? "Manual Entry"
      : registrationType === "app"
        ? "Mobile Registration"
        : registrationType === "imported" ? "Imported" : registrationType === "linked"
          ? "Linked"
          : "—";
  const formattedMemberSince = createdAt
  ? formatDate(createdAt)
  : "—";
  const formattedDateAdded = dateAdded
  ? formatDate(dateAdded)
  : "—";
  const initialLetter = (buildFullName({
    firstName: form.firstName,
    lastName: form.lastName,
    middleName: form.middleName,
  }) || "?").charAt(0);
  const formatStatus = (status) => {
    if (!status) return "—";

    return status
      .split("_")
      .map(
        (word) =>
          word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(" ");
  };

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const handleSave = () => {
    if (!onSave) return;

    onSave({
      ...donorData,

      // Personal Information
      firstName: form.firstName,
      lastName: form.lastName,
      middleName: form.middleName || "",
      nameSuffix: form.nameSuffix || "",
      fullName: buildFullName(form),
      dateOfBirth: form.dob,
      // Only a changed birthdate counts as confirmed by staff.
      dateOfBirthVerified:
        form.dob !== toInputDate(donorData?.dateOfBirth || donorData?.dob) ? true : undefined,
      gender:
        form.gender === "Male"
          ? "male"
          : form.gender === "Female"
            ? "female"
            : form.gender === "Prefer Not to Say"
              ? "prefer_not_to_say"
              : form.gender,
      mobileNumber: form.mobile,
      region: regionName,
      province: provinceName,
      municipality: municipalityName,
      barangay: barangayName,

      // Donor Information
      bloodType: form.bloodType,
      donorType: form.donorType,
      lastDonationDate: form.lastDonation,
    });
  };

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
        <div className="relative shrink-0 select-none overflow-hidden bg-gradient-to-br from-[#FBE7EA] via-[#FDF3F1] to-white">
          {/* Decorative soft circles */}
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#F3AEBB]/20" />
          <div className="pointer-events-none absolute top-6 right-24 w-28 h-28 rounded-full bg-[#F3AEBB]/25" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/80 hover:bg-white text-slate-400 hover:text-slate-600 transition-all cursor-pointer z-30"
          >
            <FiX className="w-4 h-4" />
          </button>

          {/* Profile row */}
          <div className="relative z-20 px-6 pt-7 flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="w-[76px] h-[76px] rounded-full overflow-hidden border-[3px] border-white shadow-md bg-slate-200 flex items-center justify-center">
                {photoUrl ? (
                  <img src={photoUrl} alt={buildFullName(form)} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black text-white bg-[#C8102E] w-full h-full flex items-center justify-center">
                    {initialLetter}
                  </span>
                )}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-xs p-0.5">
                <img src={Verified} alt="Verified" className="w-full h-full object-contain" />
              </div>
            </div>

            <div className="pt-1.5 space-y-2">
              <div>
                <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-none">
                  {buildFullName(form)}
                </h2>
                <p className="text-[11px] font-mono font-bold text-slate-400 tracking-wider mt-1.5">
                  {donorId}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-black rounded-full bg-white text-[#C8102E] border border-[#C8102E]/15 shadow-2xs">
                  <img src={BloodIcon} alt="" className="w-3 h-3 object-contain" />
                  {form.bloodType}
                </span>
                <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-[#22C55E] border border-emerald-100">
                  {form.donorType}
                </span>
                <span
                  className={`px-2.5 py-1 text-xs font-bold rounded-full border ${eligibilityBadgeClass(
                    donorEligibilityStatus
                  )}`}
                >
                  {donorEligibilityStatus}
                </span>
              </div>
            </div>
          </div>

          {/* --- STATS ROW --- */}
          <div className="relative z-20 px-6 mt-6 pb-5">
            <div className="flex items-center justify-between flex-wrap gap-y-4">
              <HeaderStat icon={TotDonations} value={totalDonations} label="Total Donations" showDivider />
              <HeaderStat icon={DrivesJoined} value={drivesJoined} label="Drives Joined" showDivider />
              <HeaderStat icon={ReqResponded} value={requestsResponded} label="Requests Responded" showDivider />
              <HeaderStat icon={Member} value={formattedMemberSince} label="Member Since" />
            </div>
          </div>

          {/* --- NAVIGATION TABS SELECTOR STRIP --- */}
          <div className="relative z-20 bg-white px-6 flex items-center gap-6 border-t border-slate-100">
            <button
              onClick={() => setActiveTab("overview")}
              className={`text-xs font-bold py-3 relative transition-colors cursor-pointer ${
                activeTab === "overview" ? "text-[#C8102E]" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Overview
              {activeTab === "overview" && (
                <motion.div
                  layoutId="editStripMarker"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C8102E] rounded-full"
                />
              )}
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`text-xs font-bold py-3 relative transition-colors cursor-pointer ${
                activeTab === "history" ? "text-[#C8102E]" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Donation History
              {activeTab === "history" && (
                <motion.div
                  layoutId="editStripMarker"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C8102E] rounded-full"
                />
              )}
            </button>
          </div>
        </div>

        {/* --- MAIN BODY SCROLL AREA CONTAINER --- */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50/40 space-y-4">
          <AnimatePresence mode="wait">
            {activeTab === "overview" ? (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="space-y-4"
              >
                {/* --- INFO SUBBLOCK 1: PERSONAL DETAILS MATRIX (EDITABLE) --- */}
                <InfoSection title="Personal Information">
                  <EditableField label="First Name" icon={FiUser} value={form.firstName} onChange={updateField("firstName")} />
                  <EditableField label="Middle Name" icon={FiUser} value={form.middleName} onChange={updateField("middleName")} />
                  <EditableField label="Last Name" icon={FiUser} value={form.lastName} onChange={updateField("lastName")} />
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 select-none">
                      <FiUser className="w-3.5 h-3.5 text-slate-400 shrink-0 opacity-70" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Suffix
                      </span>
                    </div>
                    <CustomSelect
                      value={form.nameSuffix || ""}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          nameSuffix: value,
                        }))
                      }
                      options={[
                        { value: "", label: "None" },
                        ...NAME_SUFFIXES.map((s) => ({ value: s, label: s })),
                      ]}
                      placeholder="Select"
                    />
                  </div>
                  <EditableField label="Date of Birth" icon={FiCalendar} type="date" value={form.dob} onChange={updateField("dob")} />
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 select-none">
                      <img
                        src={GenderIcon}
                        alt=""
                        className="w-3.5 h-3.5 object-contain shrink-0 opacity-70"
                      />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Gender
                      </span>
                    </div>

                    <CustomSelect
                      value={form.gender}
                      onChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          gender: value,
                        }))
                      }
                      options={[
                        { value: "Male", label: "Male" },
                        { value: "Female", label: "Female" },
                        {
                          value: "Prefer Not to Say",
                          label: "Prefer Not to Say",
                        },
                      ]}
                      placeholder="Select Gender"
                    />
                  </div>
                  <EditableField label="Mobile Number" icon={FiPhone} value={form.mobile} onChange={updateField("mobile")} />
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 select-none">
                      <img
                        src={RegionIcon}
                        alt=""
                        className="w-3.5 h-3.5 object-contain shrink-0 opacity-70"
                      />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Region
                      </span>
                    </div>

                    <CustomSelect
                      value={selectedRegion}
                      onChange={handleRegionChange}
                      options={allRegions.map((region) => ({
                        value: region.region_code,
                        label: region.region_name,
                      }))}
                      placeholder="Select Region"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 select-none">
                      <img
                        src={LocationIcon}
                        alt=""
                        className="w-3.5 h-3.5 object-contain shrink-0 opacity-70"
                      />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Province
                      </span>
                    </div>

                    <CustomSelect
                      value={selectedProvince}
                      onChange={handleProvinceChange}
                      options={allProvinces.map((province) => ({
                        value: province.province_code,
                        label: province.province_name,
                      }))}
                      placeholder="Select Province"
                      disabled={!selectedRegion}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 select-none">
                      <img
                        src={MunicipalityIcon}
                        alt=""
                        className="w-3.5 h-3.5 object-contain shrink-0 opacity-70"
                      />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Municipality
                      </span>
                    </div>

                    <CustomSelect
                      value={selectedMunicipality}
                      onChange={handleMunicipalityChange}
                      options={allMunicipalities.map((municipality) => ({
                        value: municipality.city_code,
                        label: municipality.city_name,
                      }))}
                      placeholder="Select Municipality/City"
                      disabled={!selectedProvince}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 select-none">
                      <img
                        src={BrgyIcon}
                        alt=""
                        className="w-3.5 h-3.5 object-contain shrink-0 opacity-70"
                      />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Barangay
                      </span>
                    </div>

                    <CustomSelect
                      value={selectedBarangay}
                      onChange={handleBarangayChange}
                      options={allBarangays.map((barangay) => ({
                        value: barangay.brgy_code,
                        label: barangay.brgy_name,
                      }))}
                      placeholder="Select Barangay"
                      disabled={!selectedMunicipality}
                    />
                  </div>
                </InfoSection>

                {/* --- INFO SUBBLOCK 2: CLINICAL DONOR PROFILES (PARTLY EDITABLE) --- */}
                <InfoSection title="Donor Details">
                  <EditableSelectField label="Blood Type" value={form.bloodType} onChange={updateField("bloodType")} options={BLOOD_TYPES} />
                  <EditableSelectField label="Donor Type" value={form.donorType} onChange={updateField("donorType")} options={DONOR_TYPES} />
                  <ReadOnlyField
                    label="Eligibility"
                    value={donorEligibilityStatus}
                    isBadge
                    badgeClass={eligibilityBadgeClass(donorEligibilityStatus)}
                  />
                  <EditableField label="Last Donation" icon={FiClock} type="date" value={form.lastDonation} onChange={updateField("lastDonation")} />
                  <ReadOnlyField label="Next Eligible" icon={FiCalendar} value={nextEligible} />
                  <ReadOnlyField label="Total Donations" value={totalDonations !== null ? totalDonations : "—"} />
                </InfoSection>

                {/* --- INFO SUBBLOCK 3: ACCOUNT & REGISTRATION (READ-ONLY) --- */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 select-none px-1">
                    <div className="w-[3px] h-3.5 bg-[#C8102E] rounded-full" />
                    <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">
                      Account &amp; Registration
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <SystemCard label="Donor Status" value={formatStatus(donorStatus)} />
                    <SystemCard label="Account Status" value={formatStatus(accountStatus)} />
                    <SystemCard label="Registration Source" value={registrationSource} />
                    <SystemCard label="Date Added" value={formattedDateAdded} />
                  </div>
                </div>

                {/* --- INFO BANNER --- */}
                <div className="flex items-start gap-2.5 px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-400 font-medium">
                  <FiInfo className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-300" />
                  <p>
                    System information is managed automatically and cannot be edited. Changes to
                    personal and donor details will be saved upon clicking Save Changes.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-sm font-medium text-slate-400 shadow-3xs"
              >
                <FiFileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                No donation ledger activities history logged under this profile.
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* --- ACTION FOOTER PANEL --- */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100 shrink-0 select-none">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-3xs"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
            className="px-5 py-2 hover:opacity-95 text-white text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-2"
          >
            <FiCheck className="w-3.5 h-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}