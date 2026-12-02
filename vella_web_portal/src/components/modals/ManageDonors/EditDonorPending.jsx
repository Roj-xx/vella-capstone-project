import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FiX, FiCheck, FiUser, FiCalendar, FiPhone, FiEdit2 } from "react-icons/fi";
import { buildFullName, getInitials, NAME_SUFFIXES } from "../../../lib/nameUtil";
import {
  regions,
  provinces,
  cities,
  barangays,
} from "../../../services/phAddress";

// --- LOCAL CUSTOM ICON IMPORTS FROM ICONS FOLDER ---
import PendingIcon from "../../../assets/images/Icons/Pending-Icon.png";
import PendingVerificationIcon from "../../../assets/images/Icons/PendingVerification-Icon.png";
import MobileRegistrationIcon from "../../../assets/images/Icons/MobileRegistration-Icon.png";
import GenderIcon from "../../../assets/images/Icons/Gender-Icon.png";
import BrgyIcon from "../../../assets/images/Icons/Brngy-Icon.png";
import MunicipalityIcon from "../../../assets/images/Icons/Municipality-Icon.png";
import RegionIcon from "../../../assets/images/Icons/Region-Icon.png";
import LocationIcon from "../../../assets/images/Icons/Location-Icon.png";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-", "not_available"];
const DONOR_TYPES = ["Regular", "Occasional", "First Time"];
const GENDERS = ["Male", "Female", "Prefer Not to Say"];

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
      className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/15 focus:border-[#F59E0B]/40 transition-colors"
    />
  </div>
);

const EditableAddressSelect = ({ label, iconSrc, value, onChange, options, disabled = false }) => (
  <div className="space-y-1.5">
    <div className="flex items-center gap-1.5 select-none">
      <img src={iconSrc} alt="" className="w-3.5 h-3.5 object-contain shrink-0 opacity-70" />
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</span>
    </div>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/15 focus:border-[#F59E0B]/40 transition-colors cursor-pointer disabled:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      <option value="">Select {label}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

// --- EDITABLE SELECT FIELD (Gender / Blood Type / Donor Type) ---
const EditableSelectField = ({ label, value, onChange, options, placeholder = "Select" }) => (
  <div className="space-y-1.5">
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block select-none">
      {label}
    </span>
    <select
      value={value}
      onChange={onChange}
      className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/15 focus:border-[#F59E0B]/40 transition-colors cursor-pointer"
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

// --- SECTION HEADER (accent bar + title) ---
const SectionHeader = ({ title }) => (
  <div className="flex items-center gap-2 select-none">
    <div className="w-[3px] h-3.5 bg-[#F59E0B] rounded-full" />
    <h4 className="text-base font-black text-slate-800 tracking-tight">{title}</h4>
  </div>
);

// Converts timestamps / "YYYY-MM-DD" strings / display dates into a date-input value.
const toInputDate = (value) => {
  if (!value) return "";

  if (typeof value === "object" && value !== null && value._seconds !== undefined) {
    const date = new Date(value._seconds * 1000);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().split("T")[0];
  }

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
};

const formatGender = (value) => {
  if (value === "male") return "Male";
  if (value === "female") return "Female";
  if (value === "prefer_not_to_say") return "Prefer Not to Say";
  return "";
};

const toBackendGender = (value) => {
  if (value === "Male") return "male";
  if (value === "Female") return "female";
  if (value === "Prefer Not to Say") return "prefer_not_to_say";
  return value;
};

const formatDonorType = (value) => {
  if (value === "first_time") return "First Time";
  if (value === "occasional") return "Occasional";
  if (value === "regular") return "Regular";
  return value || "";
};

export default function EditDonorPendingModal({ isOpen, onClose, donorData, onSave }) {
  const [allRegions, setAllRegions] = useState([]);
  const [allProvinces, setAllProvinces] = useState([]);
  const [allMunicipalities, setAllMunicipalities] = useState([]);
  const [allBarangays, setAllBarangays] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedProvince, setSelectedProvince] = useState("");
  const [selectedMunicipality, setSelectedMunicipality] = useState("");
  const [selectedBarangay, setSelectedBarangay] = useState("");

  const initialNameParts = () => ({
    firstName: donorData?.firstName || "",
    lastName: donorData?.lastName || "",
    middleName: donorData?.middleName || "",
    nameSuffix: donorData?.nameSuffix || "",
  });

  const [form, setForm] = useState(() => {
    const parts = initialNameParts();
    return {
      firstName: parts.firstName,
      lastName: parts.lastName,
      middleName: parts.middleName,
      nameSuffix: parts.nameSuffix || "",
      dob: toInputDate(donorData?.dateOfBirth || donorData?.dob),
      gender: formatGender(donorData?.gender),
      mobile: donorData?.mobileNumber || donorData?.mobile || "",
      region: donorData?.region || "",
      province: donorData?.province || "",
      municipality: donorData?.municipality || "",
      barangay: donorData?.barangay || "",
      bloodType: donorData?.bloodType || "",
      donorType: formatDonorType(donorData?.donorType) || donorData?.type || "",
      lastDonation: toInputDate(donorData?.lastDonationDate || donorData?.lastDonation),
    };
  });

  useEffect(() => {
    if (!donorData) return;
    const clean = (value) => (value === "—" ? "" : value);
    const parts = {
      firstName: donorData.firstName || "",
      lastName: donorData.lastName || "",
      middleName: donorData.middleName || "",
      nameSuffix: donorData.nameSuffix || "",
    };

    setForm({
      firstName: parts.firstName,
      lastName: parts.lastName,
      middleName: parts.middleName,
      nameSuffix: parts.nameSuffix || "",
      dob: toInputDate(donorData.dateOfBirth || donorData.dob),
      gender: formatGender(donorData.gender),
      mobile: clean(donorData.mobileNumber || donorData.mobile || ""),
      region: clean(donorData.region || ""),
      province: clean(donorData.province || ""),
      municipality: clean(donorData.municipality || donorData.address || ""),
      barangay: clean(donorData.barangay || ""),
      bloodType: donorData.bloodType || "",
      donorType: formatDonorType(donorData.donorType) || donorData.type || "",
      lastDonation: toInputDate(donorData.lastDonationDate || donorData.lastDonation),
    });
  }, [donorData]);

  useEffect(() => {
    if (!isOpen) return;
    regions().then(setAllRegions);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !donorData || !allRegions.length) return;

    const findByName = (options, key, value) => options.find(
      (option) => String(option[key] || "").toLowerCase() === String(value || "").toLowerCase()
    );

    const loadExistingLocation = async () => {
      const region = findByName(allRegions, "region_name", donorData.region);
      if (!region) return;
      setSelectedRegion(region.region_code);

      const provinceList = await provinces(region.region_code);
      setAllProvinces(provinceList);
      const province = findByName(provinceList, "province_name", donorData.province);
      if (!province) return;
      setSelectedProvince(province.province_code);

      const municipalityList = await cities(province.province_code);
      setAllMunicipalities(municipalityList);
      const municipality = findByName(municipalityList, "city_name", donorData.municipality);
      if (!municipality) return;
      setSelectedMunicipality(municipality.city_code);

      const barangayList = await barangays(municipality.city_code);
      setAllBarangays(barangayList);
      const barangay = findByName(barangayList, "brgy_name", donorData.barangay);
      if (barangay) setSelectedBarangay(barangay.brgy_code);
    };

    loadExistingLocation();
  }, [isOpen, donorData, allRegions]);

  if (!isOpen || !donorData) return null;

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleRegionChange = async (e) => {
    const code = e.target.value;
    const region = allRegions.find((item) => item.region_code === code);
    setSelectedRegion(code);
    setSelectedProvince("");
    setSelectedMunicipality("");
    setSelectedBarangay("");
    setAllMunicipalities([]);
    setAllBarangays([]);
    setForm((prev) => ({ ...prev, region: region?.region_name || "", province: "", municipality: "", barangay: "" }));
    setAllProvinces(await provinces(code));
  };

  const handleProvinceChange = async (e) => {
    const code = e.target.value;
    const province = allProvinces.find((item) => item.province_code === code);
    setSelectedProvince(code);
    setSelectedMunicipality("");
    setSelectedBarangay("");
    setAllBarangays([]);
    setForm((prev) => ({ ...prev, province: province?.province_name || "", municipality: "", barangay: "" }));
    setAllMunicipalities(await cities(code));
  };

  const handleMunicipalityChange = async (e) => {
    const code = e.target.value;
    const municipality = allMunicipalities.find((item) => item.city_code === code);
    setSelectedMunicipality(code);
    setSelectedBarangay("");
    setForm((prev) => ({ ...prev, municipality: municipality?.city_name || "", barangay: "" }));
    setAllBarangays(await barangays(code));
  };

  const handleBarangayChange = (e) => {
    const code = e.target.value;
    const barangay = allBarangays.find((item) => item.brgy_code === code);
    setSelectedBarangay(code);
    setForm((prev) => ({ ...prev, barangay: barangay?.brgy_name || "" }));
  };

  const handleSave = () => {
    if (!onSave) return;
    onSave({
      ...donorData,
      firstName: form.firstName,
      lastName: form.lastName,
      middleName: form.middleName || "",
      nameSuffix: form.nameSuffix || "",
      fullName: buildFullName(form),
      dateOfBirth: form.dob,
      dateOfBirthVerified:
        form.dob !== toInputDate(donorData?.dateOfBirth || donorData?.dob) ? true : undefined,
      gender: toBackendGender(form.gender),
      mobileNumber: form.mobile,
      region: form.region,
      province: form.province,
      municipality: form.municipality,
      barangay: form.barangay,
      bloodType: form.bloodType,
      donorType: form.donorType,
      lastDonationDate: form.lastDonation,
    });
  };

  const displayName = buildFullName(form) || "Pending Applicant";
  const initials =
    donorData?.initial ||
    getInitials(displayName);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 overflow-x-hidden">
      {/* Backdrop Blur Overlays */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
      />

      {/* Main Dialog Edit Window */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="relative bg-white w-full max-w-[840px] h-[92vh] md:h-[650px] rounded-[24px] shadow-2xl flex flex-col overflow-hidden font-sans"
      >
        {/* --- HEADER UPPER CONTAINER --- */}
        <div className="relative shrink-0 select-none overflow-hidden bg-gradient-to-br from-[#FDF0CC] via-[#FFFAEF] to-white">
          {/* Decorative soft circles */}
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#F6D488]/25" />
          <div className="pointer-events-none absolute top-6 right-24 w-28 h-28 rounded-full bg-[#F6D488]/30" />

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
                {donorData.photo ? (
                  <img src={donorData.photo} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black text-white">{initials}</span>
                )}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-xs">
                <img src={PendingIcon} alt="Pending" className="w-full h-full object-contain rounded-full" />
              </div>
            </div>

            <div className="pt-1.5 space-y-2.5">
              <div>
                <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-none">
                  {displayName}
                </h2>
                <p className="text-xs font-medium text-slate-400 mt-1.5">
                  Editing pending donor information
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full bg-amber-100/70 text-amber-600 border border-amber-200">
                <img src={PendingVerificationIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                Pending Verification
              </span>
            </div>
          </div>
        </div>

        {/* --- MAIN BODY SCROLL AREA CONTAINER --- */}
        <div className="flex-1 overflow-y-auto p-6 bg-white space-y-6">
          {/* --- VERIFICATION DETAILS (READ-ONLY) --- */}
          <div className="space-y-3.5">
            <SectionHeader title="Verification Details" />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border bg-amber-50/60 border-amber-100">
                <span className="text-[9px] font-black uppercase tracking-widest block select-none text-amber-500">
                  Donor Status
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-amber-100/70 text-amber-600 border-amber-200 w-fit">
                  <img src={PendingVerificationIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                  Pending
                </span>
              </div>
              <div className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border bg-slate-50/70 border-slate-100">
                <span className="text-[9px] font-black uppercase tracking-widest block select-none text-slate-400">
                  Account Status
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-emerald-50 text-[#22C55E] border-emerald-100 w-fit">
                  {donorData.accountStatus || "—"}
                </span>
              </div>
              <div className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border bg-slate-50/70 border-slate-100">
                <span className="text-[9px] font-black uppercase tracking-widest block select-none text-slate-400">
                  Registration Source
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border bg-slate-100 text-slate-600 border-slate-200 w-fit">
                  <img src={MobileRegistrationIcon} alt="" className="w-3.5 h-3.5 object-contain" />
                  {donorData.registrationSource || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- PERSONAL INFORMATION (EDITABLE) --- */}
          <div className="space-y-4">
            <SectionHeader title="Personal Information" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
              <EditableField label="First Name" icon={FiUser} value={form.firstName} onChange={updateField("firstName")} />
              <EditableField label="Middle Name" icon={FiUser} value={form.middleName} onChange={updateField("middleName")} />
              <EditableField label="Last Name" icon={FiUser} value={form.lastName} onChange={updateField("lastName")} />
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 select-none">
                  <FiUser className="w-3.5 h-3.5 text-slate-400 shrink-0 opacity-70" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Suffix</span>
                </div>
                <select
                  value={form.nameSuffix || ""}
                  onChange={updateField("nameSuffix")}
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/15 focus:border-[#F59E0B]/40 transition-colors cursor-pointer"
                >
                  <option value="">None</option>
                  {NAME_SUFFIXES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <EditableField label="Date of Birth" icon={FiCalendar} type="date" value={form.dob} onChange={updateField("dob")} />
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 select-none">
                  <img src={GenderIcon} alt="" className="w-3.5 h-3.5 object-contain shrink-0 opacity-70" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Gender</span>
                </div>
                <select
                  value={form.gender}
                  onChange={updateField("gender")}
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/15 focus:border-[#F59E0B]/40 transition-colors cursor-pointer"
                >
                  <option value="" disabled>
                    Select
                  </option>
                  {GENDERS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <EditableField label="Mobile Number" icon={FiPhone} value={form.mobile} onChange={updateField("mobile")} />
              <EditableAddressSelect
                label="Region"
                iconSrc={RegionIcon}
                value={selectedRegion}
                onChange={handleRegionChange}
                options={allRegions.map((region) => ({ value: region.region_code, label: region.region_name }))}
              />
              <EditableAddressSelect
                label="Province"
                iconSrc={LocationIcon}
                value={selectedProvince}
                onChange={handleProvinceChange}
                options={allProvinces.map((province) => ({ value: province.province_code, label: province.province_name }))}
                disabled={!selectedRegion}
              />
              <EditableAddressSelect
                label="Municipality"
                iconSrc={MunicipalityIcon}
                value={selectedMunicipality}
                onChange={handleMunicipalityChange}
                options={allMunicipalities.map((municipality) => ({ value: municipality.city_code, label: municipality.city_name }))}
                disabled={!selectedProvince}
              />
              <EditableAddressSelect
                label="Barangay"
                iconSrc={BrgyIcon}
                value={selectedBarangay}
                onChange={handleBarangayChange}
                options={allBarangays.map((barangay) => ({ value: barangay.brgy_code, label: barangay.brgy_name }))}
                disabled={!selectedMunicipality}
              />
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* --- DONOR DETAILS (EDITABLE) --- */}
          <div className="space-y-4">
            <SectionHeader title="Donor Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
              <EditableSelectField label="Blood Type" value={form.bloodType} onChange={updateField("bloodType")} options={BLOOD_TYPES} />
              <EditableSelectField label="Donor Type" value={form.donorType} onChange={updateField("donorType")} options={DONOR_TYPES} />
              <EditableField label="Last Donation Date" icon={FiCalendar} type="date" value={form.lastDonation} onChange={updateField("lastDonation")} />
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
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            style={{ background: "linear-gradient(to right, #F59E0B 0%, #D97706 51%, #B45309 100%)" }}
            className="px-5 py-2 hover:opacity-95 text-white text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-2"
          >
            <FiEdit2 className="w-3.5 h-3.5" />
            <FiCheck className="w-3.5 h-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}