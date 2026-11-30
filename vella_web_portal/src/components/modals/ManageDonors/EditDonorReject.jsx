import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiUser,
  FiCalendar,
  FiPhone,
  FiXCircle,
  FiCheckCircle,
  FiInfo,
  FiSave,
  FiChevronDown
} from "react-icons/fi";

// --- IMPORT THE CORRESPONDING OVERLAY CONTEXT MODAL ---
import ApproveDonor from "./ApproveDonor";

// --- LOCAL CUSTOM ICON IMPORTS FROM ICONS FOLDER ---
import CrossProfileIcon from "../../../assets/images/Icons/CrossProfile-Icon.png";
import RegisteredIcon from "../../../assets/images/Icons/Registered-Icon.png";
import MobileRegistrationIcon from "../../../assets/images/Icons/MobileRegistration-Icon.png";
import GenderIcon from "../../../assets/images/Icons/Gender-Icon.png";
import BrgyIcon from "../../../assets/images/Icons/Brngy-Icon.png";
import MunicipalityIcon from "../../../assets/images/Icons/Municipality-Icon.png";
import RegionIcon from "../../../assets/images/Icons/Region-Icon.png";
import LocationIcon from "../../../assets/images/Icons/Location-Icon.png";
import {
  regions,
  provinces,
  cities,
  barangays,
} from "../../../services/phAddress";
import {
  buildFullName,
  getInitials,
  NAME_SUFFIXES,
} from "../../../lib/nameUtil";

const toInputDate = (value) => {
  if (!value) return "";

  if (typeof value === "string") {
    if (
      value === "No Previous Donation" ||
      value === "—"
    ) {
      return "";
    }

    return value.slice(0, 10);
  }

  if (value?.toDate) {
    return value.toDate().toISOString().slice(0, 10);
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  if (value?.seconds !== undefined) {
    return new Date(value.seconds * 1000)
      .toISOString()
      .slice(0, 10);
  }

  return "";
};

// --- EDITABLE DATA FIELD COMPONENT ---
const EditDataField = ({ label, icon: Icon, iconSrc, name, value, onChange, type = "text" }) => (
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
    <input
      type={type}
      name={name}
      value={value || ""}
      onChange={onChange}
      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-sm rounded-xl focus:outline-none focus:border-slate-300 focus:bg-white transition-all tracking-tight"
    />
  </div>
);

const CustomSelect = ({
  value,
  onChange,
  options,
  placeholder = "Select",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);

  const selected = options.find(
    (option) => option.value === value
  );

  return (
    <div
      tabIndex={0}
      onBlur={(e) => {
        if (
          !e.currentTarget.contains(
            e.relatedTarget
          )
        ) {
          setOpen(false);
        }
      }}
      className="relative outline-none"
    >
      <button
        type="button"
        onClick={() =>
          !disabled &&
          setOpen((prev) => !prev)
        }
        disabled={disabled}
        className={`
          w-full
          px-4
          py-2.5
          bg-white
          border
          rounded-xl
          text-sm
          text-left
          flex
          items-center
          justify-between
          gap-2
          transition-all
          font-medium

          ${
            disabled
              ? "bg-slate-50 opacity-60 cursor-not-allowed text-slate-400"
              : "cursor-pointer text-slate-700 hover:bg-slate-50/60"
          }

          ${
            open
              ? "border-[#870013] ring-2 ring-[#870013]/5"
              : "border-slate-200"
          }
        `}
      >
        <span
          className={`truncate ${
            selected
              ? ""
              : "text-slate-400"
          }`}
        >
          {selected
            ? selected.label
            : placeholder}
        </span>

        <FiChevronDown
          className={`
            shrink-0
            text-slate-400
            transition-transform
            duration-200

            ${
              open
                ? "rotate-180"
                : ""
            }
          `}
        />
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{
              opacity: 0,
              y: -6,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -6,
            }}
            className="
              absolute
              left-0
              right-0
              bottom-full
              mb-1.5
              max-h-56
              overflow-y-auto
              bg-white
              border
              border-slate-200
              rounded-2xl
              shadow-xl
              z-50
              p-1.5
            "
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-400 font-medium">
                No options available
              </div>
            ) : (
              options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onMouseDown={(e) =>
                    e.preventDefault()
                  }
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`
                    w-full
                    px-3
                    py-2
                    rounded-xl
                    text-left
                    text-sm
                    font-medium
                    transition-colors
                    cursor-pointer

                    ${
                      value === option.value
                        ? "bg-red-50 text-[#870013] font-semibold"
                        : "hover:bg-slate-50 text-slate-600"
                    }
                  `}
                >
                  {option.label}
                </button>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- SECTION HEADER ---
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

export default function EditDonorRejectedModal({isOpen, onClose, onSave, onApprove, donorData}) {
  // --- SUB-MODAL TRANSITION STATE CONTROLLER ---
  const [showApproveModal, setShowApproveModal] = useState(false);
  // --- Philippine Location Selection ---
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
  // --- LOCAL FORM STATE INITIALIZATION ---
  const [formData, setFormData] = useState(() => {
    const parts = {
      firstName: donorData?.firstName || "",
      lastName: donorData?.lastName || "",
      middleName: donorData?.middleName || "",
      nameSuffix: donorData?.nameSuffix || "",
    };

    return {
      firstName: parts.firstName,
      lastName: parts.lastName,
      middleName: parts.middleName,
      nameSuffix: parts.nameSuffix || "",
      dateOfBirth: toInputDate(donorData?.dateOfBirth || donorData?.dob),
      gender: donorData?.gender || "",
      mobileNumber: donorData?.mobileNumber || donorData?.mobile || "",
      region: donorData?.region || "",
      province: donorData?.province || "",
      municipality: donorData?.municipality || donorData?.address || "",
      barangay: donorData?.barangay || "",
      bloodType: donorData?.bloodType || "",
      donorType: donorData?.donorType || donorData?.type || "",
      lastDonationDate: toInputDate(
        donorData?.lastDonationDate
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
    if (!donorData) return;

    const parts = {
      firstName: donorData.firstName || "",
      lastName: donorData.lastName || "",
      middleName: donorData.middleName || "",
      nameSuffix: donorData.nameSuffix || "",
    };

    setFormData({
      firstName: parts.firstName,
      lastName: parts.lastName,
      middleName: parts.middleName,
      nameSuffix: parts.nameSuffix || "",
      dateOfBirth: toInputDate(
        donorData.dateOfBirth ||
        donorData.dob
      ),

      gender:
        donorData.gender === "male"
          ? "Male"
          : donorData.gender === "female"
            ? "Female"
            : donorData.gender === "prefer_not_to_say"
              ? "Prefer Not to Say"
              : donorData.gender || "",

      mobileNumber:
        donorData.mobileNumber ||
        donorData.mobile ||
        "",

      region:
        donorData.region ||
        "",

      province:
        donorData.province ||
        "",

      municipality:
        donorData.municipality ||
        donorData.address ||
        "",

      barangay:
        donorData.barangay ||
        "",

      bloodType:
        donorData.bloodType ||
        "",

      donorType:
        donorData.donorType === "regular"
          ? "Regular"
          : donorData.donorType === "occasional"
            ? "Occasional"
            : donorData.donorType === "first_time"
              ? "First Time"
              : donorData.type || "",

      lastDonationDate: toInputDate(
        donorData.lastDonationDate
      ),
    });
  }, [donorData]);

  useEffect(() => {
    if (!isOpen || !donorData || !allRegions.length) {
      return;
    }

    const loadExistingLocation = async () => {
      const region = allRegions.find(
        (item) =>
          item.region_name === donorData.region
      );

      if (!region) return;

      setSelectedRegion(region.region_code);

      const provinceList = await provinces(
        region.region_code
      );

      setAllProvinces(provinceList);

      const province = provinceList.find(
        (item) =>
          item.province_name === donorData.province
      );

      if (!province) return;

      setSelectedProvince(
        province.province_code
      );

      const municipalityList = await cities(
        province.province_code
      );

      setAllMunicipalities(
        municipalityList
      );

      const municipality =
        municipalityList.find(
          (item) =>
            item.city_name ===
            donorData.municipality
        );

      if (!municipality) return;

      setSelectedMunicipality(
        municipality.city_code
      );

      const barangayList = await barangays(
        municipality.city_code
      );

      setAllBarangays(barangayList);

      const barangay =
        barangayList.find(
          (item) =>
            item.brgy_name ===
            donorData.barangay
        );

      if (!barangay) return;

      setSelectedBarangay(
        barangay.brgy_code
      );
    };

    loadExistingLocation();
  }, [
    isOpen,
    donorData,
    allRegions,
  ]);

  const handleRegionChange = async (regionCode) => {
    setSelectedRegion(regionCode);

    setSelectedProvince("");
    setSelectedMunicipality("");
    setSelectedBarangay("");

    setAllProvinces([]);
    setAllMunicipalities([]);
    setAllBarangays([]);

    const region = allRegions.find(
      (item) =>
        item.region_code === regionCode
    );

    if (region) {
      setFormData((prev) => ({
        ...prev,
        region: region.region_name,
        province: "",
        municipality: "",
        barangay: "",
      }));
    }

    const provinceList =
      await provinces(regionCode);

    setAllProvinces(provinceList);
  };

  const handleProvinceChange = async (
    provinceCode
  ) => {
    setSelectedProvince(provinceCode);

    setSelectedMunicipality("");
    setSelectedBarangay("");

    setAllMunicipalities([]);
    setAllBarangays([]);

    const province = allProvinces.find(
      (item) =>
        item.province_code === provinceCode
    );

    if (province) {
      setFormData((prev) => ({
        ...prev,
        province: province.province_name,
        municipality: "",
        barangay: "",
      }));
    }

    const municipalityList =
      await cities(provinceCode);

    setAllMunicipalities(
      municipalityList
    );
  };

  const handleMunicipalityChange = async (
    municipalityCode
  ) => {
    setSelectedMunicipality(
      municipalityCode
    );

    setSelectedBarangay("");

    setAllBarangays([]);

    const municipality =
      allMunicipalities.find(
        (item) =>
          item.city_code ===
          municipalityCode
      );

    if (municipality) {
      setFormData((prev) => ({
        ...prev,
        municipality:
          municipality.city_name,
        barangay: "",
      }));
    }

    const barangayList =
      await barangays(municipalityCode);

    setAllBarangays(barangayList);
  };

  const handleBarangayChange = (
    barangayCode
  ) => {
    setSelectedBarangay(barangayCode);

    const barangay =
      allBarangays.find(
        (item) =>
          item.brgy_code === barangayCode
      );

    if (barangay) {
      setFormData((prev) => ({
        ...prev,
        barangay:
          barangay.brgy_name,
      }));
    }
  };

  if (!isOpen || !donorData) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Action Handler: Save Changes Only
  const handleSaveChangesOnly = async () => {
    if (!onSave) {
      return;
    }

    await onSave({
      ...donorData,
      ...formData,
    });
  };

  // Action Handler: Save and Redirect to Approve Setup
  const handleSaveAndApproveRedirect = () => {
    setShowApproveModal(true);
  };

  const displayName = buildFullName(formData);
  const initials =
    donorData.initial ||
    getInitials(displayName);

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-x-hidden">
        {/* Backdrop Blurs */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        />

        {/* Main Dialog Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          className="relative bg-white w-full max-w-[840px] h-[92vh] md:h-[650px] rounded-[24px] shadow-2xl flex flex-col overflow-hidden font-sans"
        >
          {/* --- HEADER UPPER CONTAINER --- */}
          <div className="relative shrink-0 select-none overflow-hidden bg-gradient-to-br from-[#FCE1E4] via-[#FEF3F4] to-white">
            <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#F3AEBB]/25" />
            <div className="pointer-events-none absolute top-6 right-24 w-28 h-28 rounded-full bg-[#F3AEBB]/30" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/80 hover:bg-white text-slate-400 hover:text-slate-600 transition-all cursor-pointer z-30"
            >
              <FiX className="w-4 h-4" />
            </button>

            {/* Profile Row */}
            <div className="relative z-20 px-6 pt-7 pb-7 flex items-start gap-4">
              <div className="relative shrink-0">
                <div className="w-[76px] h-[76px] rounded-full overflow-hidden border-[3px] border-white shadow-md bg-[#870013] flex items-center justify-center">
                  <span className="text-2xl font-black text-white">{initials}</span>
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#C8102E] border-2 border-white flex items-center justify-center shadow-xs">
                  <img src={CrossProfileIcon} alt="Rejected" className="w-full h-full object-contain rounded-full" />
                </div>
              </div>

              <div className="pt-1.5 space-y-2.5">
                <div>
                  <h2 className="text-[22px] font-black text-slate-900 tracking-tight leading-none">
                    Edit Profile: {buildFullName(formData) || "Donor Profile"}
                  </h2>
                  <p className="text-xs font-medium text-slate-400 mt-1.5">
                    Modifying records for Rejected Account Reference: {donorData?.id || "—"}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full bg-red-100/70 text-[#C8102E] border border-red-200">
                  <FiXCircle className="w-3.5 h-3.5" />
                  Needs Correction
                </span>
              </div>
            </div>
          </div>

          {/* --- MAIN BODY INPUT FORM AREA --- */}
          <div className="flex-1 overflow-y-auto p-6 bg-white space-y-6">
            
            {/* --- CORRECTION DETAILS SECTION --- */}
            <div className="space-y-3.5">
              <SectionHeader title="Correction Details" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatusCard
                  label="Donor Status"
                  value="Rejected"
                  Icon={FiXCircle}
                  highlighted
                />

                <StatusCard
                  label="Account Status"
                  value={
                    donorData?.accountStatus
                      ? donorData.accountStatus
                          .split("_")
                          .map(
                            (word) =>
                              word.charAt(0).toUpperCase() +
                              word.slice(1)
                          )
                          .join(" ")
                      : "—"
                  }
                  iconSrc={RegisteredIcon}
                />

                <StatusCard
                  label="Registration Source"
                  value={
                    donorData?.registrationType === "app"
                      ? "Mobile Registration"
                      : donorData?.registrationType === "manual"
                        ? "Manual Entry"
                        : donorData?.registrationType === "imported" ? "Imported" : donorData?.registrationType === "linked"
                          ? "Linked"
                          : "—"
                  }
                  iconSrc={MobileRegistrationIcon}
                />
                <div className="rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border bg-slate-50/70 border-slate-100">
                  <span className="text-[9px] font-black uppercase tracking-widest block select-none text-slate-400">
                    Date Rejected
                  </span>
                  <span className="text-sm font-bold text-slate-700">{donorData?.dateRejected || "—"}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* --- PERSONAL INFORMATION EDIT CONTROLS --- */}
            <div className="space-y-4">
              <SectionHeader title="Personal Information" />
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                <EditDataField label="First Name" icon={FiUser} name="firstName" value={formData.firstName} onChange={handleInputChange} />
                <EditDataField label="Middle Name" icon={FiUser} name="middleName" value={formData.middleName} onChange={handleInputChange} />
                <EditDataField label="Last Name" icon={FiUser} name="lastName" value={formData.lastName} onChange={handleInputChange} />
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 select-none">
                    <FiUser className="w-3.5 h-3.5 text-slate-400 shrink-0 opacity-70" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Suffix
                    </span>
                  </div>
                  <CustomSelect
                    value={formData.nameSuffix || ""}
                    onChange={(value) =>
                      setFormData((prev) => ({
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
                <EditDataField
                  label="Date of Birth"
                  icon={FiCalendar}
                  name="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth || ""}
                  onChange={handleInputChange}
                />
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
                    value={formData.gender}
                    onChange={(value) =>
                      setFormData((prev) => ({
                        ...prev,
                        gender: value,
                      }))
                    }
                    options={[
                      {
                        value: "Male",
                        label: "Male",
                      },
                      {
                        value: "Female",
                        label: "Female",
                      },
                      {
                        value: "Prefer Not to Say",
                        label: "Prefer Not to Say",
                      },
                    ]}
                    placeholder="Select Gender"
                  />
                </div>
                <EditDataField label="Mobile Number" icon={FiPhone} name="mobileNumber" value={formData.mobileNumber} onChange={handleInputChange} />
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
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 select-none">
                    <img
                      src={MunicipalityIcon}
                      alt=""
                      className="w-3.5 h-3.5 object-contain shrink-0"
                    />

                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Municipality
                    </span>
                  </div>

                  <CustomSelect
                    value={selectedMunicipality}
                    onChange={handleMunicipalityChange}
                    options={allMunicipalities.map(
                      (municipality) => ({
                        value: municipality.city_code,
                        label: municipality.city_name,
                      })
                    )}
                    placeholder="Select Municipality/City"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 select-none">
                    <img
                      src={BrgyIcon}
                      alt=""
                      className="w-3.5 h-3.5 object-contain shrink-0"
                    />

                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Barangay
                    </span>
                  </div>

                  <CustomSelect
                    value={selectedBarangay}
                    onChange={handleBarangayChange}
                    options={allBarangays.map(
                      (barangay) => ({
                        value: barangay.brgy_code,
                        label: barangay.brgy_name,
                      })
                    )}
                    placeholder="Select Barangay"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* --- DONOR PROFILE EDIT CONTROLS --- */}
            <div className="space-y-4">
              <SectionHeader title="Donor Information" />
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 select-none">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Blood Type
                    </span>
                  </div>

                  <CustomSelect
                    value={formData.bloodType}
                    onChange={(value) =>
                      setFormData((prev) => ({
                        ...prev,
                        bloodType: value,
                      }))
                    }
                    options={[
                      {
                        value: "A+",
                        label: "A+",
                      },
                      {
                        value: "A-",
                        label: "A-",
                      },
                      {
                        value: "B+",
                        label: "B+",
                      },
                      {
                        value: "B-",
                        label: "B-",
                      },
                      {
                        value: "AB+",
                        label: "AB+",
                      },
                      {
                        value: "AB-",
                        label: "AB-",
                      },
                      {
                        value: "O+",
                        label: "O+",
                      },
                      {
                        value: "O-",
                        label: "O-",
                      },
                      {
                        value: "not_available",
                        label: "Not Available",
                      },
                    ]}
                    placeholder="Select Blood Type"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 select-none">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Donor Type
                    </span>
                  </div>

                  <CustomSelect
                    value={formData.donorType}
                    onChange={(value) =>
                      setFormData((prev) => ({
                        ...prev,
                        donorType: value,
                      }))
                    }
                    options={[
                      {
                        value: "Regular",
                        label: "Regular",
                      },
                      {
                        value: "Occasional",
                        label: "Occasional",
                      },
                      {
                        value: "First Time",
                        label: "First Time",
                      },
                    ]}
                    placeholder="Select Donor Type"
                  />
                </div>
                <EditDataField
                  label="Last Donation Date"
                  icon={FiCalendar}
                  name="lastDonationDate"
                  type="date"
                  value={formData.lastDonationDate || ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* --- CRITICAL ADVISORY PANEL WARNING --- */}
            <div className="flex items-start gap-2.5 px-4 py-3 bg-amber-50/60 border border-amber-100 rounded-xl text-xs text-amber-700 font-medium">
            <FiInfo className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-500" />
            <p className="leading-relaxed">
                Donor information may be corrected either by the donor through the VELLA mobile
                application or by an authorized administrator after verifying the updated
                information.
            </p>
            </div>
          </div>

          {/* --- FOOTER SELECTION BUTTON ACTION PANEL --- */}
          <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100 shrink-0 select-none">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-3xs"
            >
              Cancel
            </button>

            <div className="flex items-center gap-3">
              {/* SAVE PROFILE PROFILE BLOCK ONLY */}
              <button
                type="button"
                onClick={handleSaveChangesOnly}
                className="px-5 py-2 border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer flex items-center gap-2 shadow-3xs"
              >
                <FiSave className="w-3.5 h-3.5 text-slate-400" />
                <span>Save Changes</span>
              </button>

              {/* SAVE CHANGES AND DEEP ROUTE APPROVAL CHANNELS */}
              <button
                type="button"
                onClick={handleSaveAndApproveRedirect}
                style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
                className="px-5 py-2 hover:opacity-95 text-white text-xs font-bold rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-2"
              >
                <FiCheckCircle className="w-3.5 h-3.5" />
                <span>Save Changes & Approve</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* --- FLOATING CONDITIONAL APPROVAL OVERLAY MODAL --- */}
      <AnimatePresence>
        {showApproveModal && (
          <ApproveDonor
            isOpen={showApproveModal}
            onClose={() => setShowApproveModal(false)}
            donorData={{ ...donorData, ...formData }}
            onConfirm={(data) => {
              if (onApprove) {
                onApprove(data);
              }
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}