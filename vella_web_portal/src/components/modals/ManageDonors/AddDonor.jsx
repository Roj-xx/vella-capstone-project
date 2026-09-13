import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiChevronDown, FiArrowRight, FiArrowLeft, FiInfo, FiCheck, FiDroplet } from "react-icons/fi";
import api from "../../../services/api";

// --- IMPORT PHILIPPINE ADDRESS METHODS (LOCAL CANONICAL DATASET) ---
import { regions, provinces, cities, barangays } from "../../../services/phAddress";
import { NAME_SUFFIXES } from "../../../lib/nameUtil";

// --- CUSTOM LOCAL ASSETS IMPORT ---
import DoneIcon from "../../../assets/images/Icons/Done-Icon.png";
import BasicInfoActive from "../../../assets/images/Icons/BasicInfoActive.png";
import DonorInfo from "../../../assets/images/Icons/DonorInfo.png";
import DonorInfoActive from "../../../assets/images/Icons/DonorInfoActive.png";
import Review from "../../../assets/images/Icons/Review.png";
import ReviewActive from "../../../assets/images/Icons/ReviewActive.png";

// --- CUSTOM SELECT: replaces native <select> so the open dropdown panel can actually
// have rounded corners — native <select> option lists are OS-rendered and can't be
// styled with border-radius in any browser, which is why they showed pointy corners. ---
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

export default function AddDonorModal({ isOpen, onClose, onDonorAdded }) {
  const [currentStep, setCurrentStep] = useState(1);

  // --- Step 1 States (Basic Information Fields) ---
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [nameSuffix, setNameSuffix] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");

  // --- Geographic Data Selection Arrays & Display Strings ---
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

  // --- Step 2 States (Donor Information Fields) ---
  const [bloodType, setBloodType] = useState("");
  const [donorType, setDonorType] = useState("");
  const [lastDonationDate, setLastDonationDate] = useState("");

  // Added "NA" option and made blood type mandatory
  const bloodTypeOptions = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
  const donorTypeOptions = ["Regular", "Occasional", "First Time"];

  // --- FORM VALIDATION: every field is required ---
  const [touchedStep1, setTouchedStep1] = useState(false);
  const [touchedStep2, setTouchedStep2] = useState(false);

  const isStep1Valid =
    firstName.trim() !== "" &&
    lastName.trim() !== "" &&
    dob !== "" &&
    gender !== "" &&
    mobileNumber.trim() !== "" &&
    selectedRegion !== "" &&
    selectedProvince !== "" &&
    selectedMunicipality !== "" &&
    selectedBarangay !== "";

  // Required validation now includes bloodType; lastDonationDate is optional
  const isStep2Valid = bloodType !== "" && donorType !== "";

  const fieldErrorClass = (hasError) =>
    hasError
      ? "border-red-400 ring-1 ring-red-200 focus:ring-red-200 focus:border-red-400"
      : "border-slate-200 focus:ring-[#870013]/5 focus:border-[#870013]";

  const buildDisplayName = () =>
    [firstName, middleName, lastName, nameSuffix]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(" ");

  // Fetch standard PH Geographic dataset arrays locally on component render
  useEffect(() => {
    if (!isOpen) return;
    regions().then((data) => setAllRegions(data));
  }, [isOpen]);

  // Handle Region Selection
  const handleRegionChange = (regionCode) => {
    setSelectedRegion(regionCode);
    setSelectedProvince("");
    setSelectedMunicipality("");
    setSelectedBarangay("");
    setAllProvinces([]);
    setAllMunicipalities([]);
    setAllBarangays([]);

    const match = allRegions.find((r) => r.region_code === regionCode);
    setRegionName(match ? match.region_name : "");

    provinces(regionCode).then((data) => setAllProvinces(data));
  };

  // Handle Province Selection
  const handleProvinceChange = (provinceCode) => {
    setSelectedProvince(provinceCode);
    setSelectedMunicipality("");
    setSelectedBarangay("");
    setAllMunicipalities([]);
    setAllBarangays([]);

    const match = allProvinces.find((p) => p.province_code === provinceCode);
    setProvinceName(match ? match.province_name : "");

    cities(provinceCode).then((data) => setAllMunicipalities(data));
  };

  // Handle City/Municipality Selection
  const handleMunicipalityChange = (munCode) => {
    setSelectedMunicipality(munCode);
    setSelectedBarangay("");
    setAllBarangays([]);

    const match = allMunicipalities.find((m) => m.city_code === munCode);
    setMunicipalityName(match ? match.city_name : "");

    barangays(munCode).then((data) => setAllBarangays(data));
  };

  // Handle Barangay Selection
  const handleBarangayChange = (brgyCode) => {
    setSelectedBarangay(brgyCode);

    const match = allBarangays.find((b) => b.brgy_code === brgyCode);
    setBarangayName(match ? match.brgy_name : "");
  };

  // Format Dates beautifully for Step 3 Review Panel
  const formatReviewDate = (dateString) => {
    if (!dateString) return "—";
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  // Reset all form fields back to defaults
  const resetFields = () => {
    setCurrentStep(1);
    setFirstName(""); setLastName(""); setMiddleName(""); setNameSuffix("");
    setDob("");
    setGender(""); setMobileNumber("");
    setSelectedRegion(""); setSelectedProvince(""); setSelectedMunicipality(""); setSelectedBarangay("");
    setRegionName(""); setProvinceName(""); setMunicipalityName(""); setBarangayName("");
    setAllProvinces([]); setAllMunicipalities([]); setAllBarangays([]);
    setBloodType(""); setDonorType(""); setLastDonationDate("");
    setTouchedStep1(false); setTouchedStep2(false);
  };

  const handleCloseAndReset = () => {
    resetFields();
    onClose();
  };

  // Advance from Step 1 -> 2, or Step 2 -> 3 — blocked until that step's required
  // fields are filled in.
  const handleNextStep = () => {
    if (currentStep === 1) {
      if (!isStep1Valid) {
        setTouchedStep1(true);
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!isStep2Valid) {
        setTouchedStep2(true);
        return;
      }
      setCurrentStep(3);
    }
  };

  // "Save Donor" (Step 3): build the record and close modal.
  const handleSaveDonor = async () => {
    if (!isStep1Valid) {
      setTouchedStep1(true);
      setCurrentStep(1);
      return;
    }

    if (!isStep2Valid) {
      setTouchedStep2(true);
      setCurrentStep(2);
      return;
    }

    try {
      const donorTypeMap = {
        "Regular": "regular",
        "Occasional": "occasional",
        "First Time": "first_time",
      };

      const payload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        middleName: middleName.trim(),
        nameSuffix: nameSuffix.trim(),
        dateOfBirth: dob,
        gender: gender.toLowerCase(),
        mobileNumber: mobileNumber.startsWith("09")
          ? mobileNumber
          : `0${mobileNumber}`,
        region: regionName,
        province: provinceName,
        municipality: municipalityName,
        barangay: barangayName,
        bloodType,
        donorType: donorTypeMap[donorType] || donorType,
      };

      if (lastDonationDate) {
        payload.lastDonationDate = lastDonationDate;
      }

      const response = await api.post(
        "/donor-applications/manual",
        payload
      );

      console.log(
        "Manual donor created successfully:",
        response.data
      );

      if (onDonorAdded) {
        onDonorAdded({
          name: buildDisplayName(),
          fullName: buildDisplayName(),
          data: response.data?.data,
        });
      }

      resetFields();
      onClose();

    } catch (error) {
      console.error(
        "Failed to create manual donor:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
        "Unable to create manual donor."
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
      />

      {/* Main Multi-Step Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative bg-white w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden font-['Google_Sans',_sans-serif] z-10 text-slate-700 transition-all duration-300"
      >
        {/* Render Headers and Stepper Trackers for Steps 1, 2, & 3 */}
        {currentStep <= 3 && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Add New Donor</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Step {currentStep} of 3 — {currentStep === 1 ? "Basic Information" : currentStep === 2 ? "Donor Information" : "Review & Save"}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            {/* --- MULTI-STEP CONNECTOR TRACKER --- */}
            <div className="px-12 pt-5 pb-2 flex items-start justify-center select-none bg-white">
              <div className="flex w-full max-w-lg relative justify-between items-start">
                
                {/* Step 1: Basic Information Node */}
                <div className="flex flex-col items-center z-10 w-28 text-center">
                  <img 
                    src={currentStep > 1 ? DoneIcon : BasicInfoActive} 
                    alt="Basic Info" 
                    className="w-9 h-9 object-contain"
                  />
                  <span className={`text-[11px] font-bold mt-2 tracking-wide ${currentStep >= 1 ? "text-[#870013]" : "text-slate-400"}`}>
                    Basic Information
                  </span>
                </div>

                {/* Connecting Line 1 */}
                <div className={`h-[2px] flex-1 mt-[18px] transition-colors duration-300 ${currentStep > 1 ? "bg-[#870013]" : "bg-slate-100"}`} />

                {/* Step 2: Donor Address Location Node */}
                <div className="flex flex-col items-center z-10 w-28 text-center">
                  <img 
                    src={currentStep === 2 ? DonorInfoActive : (currentStep > 2 ? DoneIcon : DonorInfo)} 
                    alt="Donor Location" 
                    className="w-9 h-9 object-contain"
                  />
                  <span className={`text-[11px] font-bold mt-2 tracking-wide ${currentStep >= 2 ? "text-[#870013]" : "text-slate-400"}`}>
                    Donor Information
                  </span>
                </div>

                {/* Connecting Line 2 */}
                <div className={`h-[2px] flex-1 mt-[18px] transition-colors duration-300 ${currentStep > 2 ? "bg-[#870013]" : "bg-slate-100"}`} />

                {/* Step 3: Review Confirmation Node */}
                <div className="flex flex-col items-center z-10 w-28 text-center">
                  <img 
                    src={currentStep === 3 ? ReviewActive : Review} 
                    alt="Review" 
                    className="w-9 h-9 object-contain"
                  />
                  <span className={`text-[11px] font-bold mt-2 tracking-wide ${currentStep === 3 ? "text-[#870013]" : "text-slate-400"}`}>
                    Review & Save
                  </span>
                </div>

              </div>
            </div>
          </>
        )}

        {/* Form Working Area Container */}
        <div className="p-6 max-h-[440px] overflow-y-auto custom-scrollbar bg-white">
          <AnimatePresence mode="wait">
            
            {/* --- STEP 1: BASIC DETAILS & ADDRESS --- */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4"
              >
                {/* First Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">First Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Juan"
                    className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all font-medium text-slate-800 ${fieldErrorClass(touchedStep1 && !firstName.trim())}`}
                  />
                </div>

                {/* Middle Name (Optional) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Middle Name <span className="text-slate-400 normal-case font-medium">(optional)</span></label>
                  <input
                    type="text"
                    value={middleName}
                    onChange={(e) => setMiddleName(e.target.value)}
                    placeholder="e.g. Santos"
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all font-medium text-slate-800"
                  />
                </div>

                {/* Last Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Last Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Dela Cruz"
                    className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all font-medium text-slate-800 ${fieldErrorClass(touchedStep1 && !lastName.trim())}`}
                  />
                </div>

                {/* Suffix Name (Optional) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Suffix <span className="text-slate-400 normal-case font-medium">(optional)</span></label>
                  <CustomSelect
                    value={nameSuffix}
                    onChange={setNameSuffix}
                    options={[
                      { value: "", label: "None" },
                      ...NAME_SUFFIXES.map((s) => ({ value: s, label: s })),
                    ]}
                    placeholder="Select suffix"
                  />
                </div>

                {/* Date of Birth */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Date of Birth <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className={`w-full px-4 py-2.5 bg-white border rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 transition-all font-medium ${fieldErrorClass(touchedStep1 && !dob)}`}
                  />
                </div>

                {/* Gender */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Gender <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={gender}
                    onChange={setGender}
                    options={[
                      { value: "Male", label: "Male" },
                      { value: "Female", label: "Female" },
                    ]}
                    placeholder="Select gender"
                    hasError={touchedStep1 && !gender}
                  />
                </div>

                {/* Mobile Number */}
                <div className="space-y-1.5 col-span-1 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Mobile Number <span className="text-red-500">*</span></label>
                  <div className="relative flex items-center">
                    <span className="absolute left-4 text-sm font-medium text-slate-500 border-r border-slate-200 pr-2.5">+63</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="9xx xxx xxxx"
                      className={`w-full pl-16 pr-4 py-2.5 bg-white border rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all font-medium text-slate-800 ${fieldErrorClass(touchedStep1 && !mobileNumber.trim())}`}
                    />
                  </div>
                </div>

                {/* Region Select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Region <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={selectedRegion}
                    onChange={handleRegionChange}
                    options={allRegions.map((reg) => ({ value: reg.region_code, label: reg.region_name }))}
                    placeholder="Select Region"
                    hasError={touchedStep1 && !selectedRegion}
                  />
                </div>

                {/* Province Select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Province <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={selectedProvince}
                    onChange={handleProvinceChange}
                    options={allProvinces.map((prov) => ({ value: prov.province_code, label: prov.province_name }))}
                    placeholder="Select Province"
                    disabled={!selectedRegion}
                    hasError={touchedStep1 && !selectedProvince}
                  />
                </div>

                {/* City / Municipality Select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Municipality <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={selectedMunicipality}
                    onChange={handleMunicipalityChange}
                    options={allMunicipalities.map((mun) => ({ value: mun.city_code, label: mun.city_name }))}
                    placeholder="Select Municipality/City"
                    disabled={!selectedProvince}
                    hasError={touchedStep1 && !selectedMunicipality}
                  />
                </div>

                {/* Barangay Select */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Barangay <span className="text-red-500">*</span></label>
                  <CustomSelect
                    value={selectedBarangay}
                    onChange={handleBarangayChange}
                    options={allBarangays.map((brgy) => ({ value: brgy.brgy_code, label: brgy.brgy_name }))}
                    placeholder="Select Barangay"
                    disabled={!selectedMunicipality}
                    hasError={touchedStep1 && !selectedBarangay}
                  />
                </div>

                {touchedStep1 && !isStep1Valid && (
                  <div className="col-span-1 md:col-span-2 text-xs font-semibold text-red-500 flex items-center gap-1.5 -mt-1">
                    <FiInfo className="shrink-0" /> Please fill out all required fields before continuing.
                  </div>
                )}
              </motion.div>
            )}

            {/* --- STEP 2: DONOR SPECIFIC CONFIGURATION (PILLS VIEW) --- */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {/* Blood Type Selector Pills — Now Required, with a separate "Not Available" info card below */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Blood Type <span className="text-red-500">*</span></label>
                  <div className={`flex flex-wrap gap-2 pt-1 pb-1 px-1 -mx-1 rounded-xl ${touchedStep2 && !bloodType ? "ring-1 ring-red-200" : ""}`}>
                    {bloodTypeOptions.map((type) => {
                      const isSelected = bloodType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setBloodType(type)}
                          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 cursor-pointer min-w-[54px] text-center ${
                            isSelected
                              ? "bg-red-50 border-[#870013] text-[#870013] ring-1 ring-[#870013]"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>

                  {/* "Blood Type Not Available" info card — separate from the chip selector */}
                  {(() => {
                    const isNASelected = bloodType === "not_available";
                    return (
                      <div
                        className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all duration-200 ${
                          isNASelected ? "bg-red-50 border-[#870013] ring-1 ring-[#870013]" : "bg-slate-50/60 border-slate-200"
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isNASelected ? "bg-white text-[#870013]" : "bg-white text-slate-400"}`}>
                          <FiDroplet className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-700">Blood Type Not Available</p>
                          <p className="text-xs text-slate-400 font-medium mt-0.5 leading-relaxed">
                            Select this option when the donor's blood type has not yet been determined, verified, or documented.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBloodType(isNASelected ? "" : "not_available")}
                          className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                            isNASelected
                              ? "bg-[#870013] border-[#870013] text-white"
                              : "border-[#870013] text-[#870013] hover:bg-red-50"
                          }`}
                        >
                          {isNASelected ? "Selected" : "Select"}
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Donor Type Selector Pills */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">Donor Type <span className="text-red-500">*</span></label>
                  <div className={`flex flex-wrap gap-3 pt-1 pb-1 px-1 -mx-1 rounded-xl ${touchedStep2 && !donorType ? "ring-1 ring-red-200" : ""}`}>
                    {donorTypeOptions.map((option) => {
                      const isSelected = donorType === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setDonorType(option)}
                          className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all duration-200 cursor-pointer ${
                            isSelected
                              ? "bg-red-50 border-[#870013] text-[#870013] ring-1 ring-[#870013]"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Last Donation Date */}
                <div className="space-y-1.5 max-w-md">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Last Donation Date <span className="text-slate-400 normal-case font-medium">(optional)</span>
                  </label>
                  <input
                    type="date"
                    value={lastDonationDate}
                    onChange={(e) => setLastDonationDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium"
                  />
                </div>

                {touchedStep2 && !isStep2Valid && (
                  <div className="text-xs font-semibold text-red-500 flex items-center gap-1.5 -mt-2">
                    <FiInfo className="shrink-0" /> Please fill out all required fields before continuing.
                  </div>
                )}

                {/* Informational Disclaimer Box (Adjusted to describe Blood Type as required with 'NA' option) */}
                <div className="flex gap-3 p-4 bg-[#EFF6FF] rounded-xl border border-[#DBEAFE] text-[#1E40AF]">
                  <FiInfo className="text-lg shrink-0 mt-0.5 text-[#3B82F6]" />
                  <p className="text-xs leading-relaxed font-medium">
                    Blood Type, Donor Type, and Last Donation Date are required to complete this profile. If the donor's blood type is unknown, choose the <span className="font-bold text-[#1E3A8A]">NA</span> option to proceed.
                  </p>
                </div>
              </motion.div>
            )}

            {/* --- STEP 3: DUAL-CARD REVIEW AND SAVE SUMMARY INTERFACE --- */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {/* CARD 1: BASIC INFORMATION */}
                <div className="bg-[#f8fafc] border border-slate-100 rounded-2xl p-5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-3">Basic Information</h4>
                  <div className="space-y-3.5 text-sm font-medium">
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Full Name</span>
                      <span className="text-slate-800 font-semibold">{buildDisplayName() || "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Date of Birth</span>
                      <span className="text-slate-800">{formatReviewDate(dob)}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Gender</span>
                      <span className="text-slate-800">{gender || "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Mobile</span>
                      <span className="text-slate-800">{mobileNumber ? `+63 ${mobileNumber}` : "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Region</span>
                      <span className="text-slate-800">{regionName || "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Province</span>
                      <span className="text-slate-800">{provinceName || "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Municipality</span>
                      <span className="text-slate-800">{municipalityName || "—"}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Barangay</span>
                      <span className="text-slate-800">{barangayName || "—"}</span>
                    </div>
                  </div>
                </div>

                {/* CARD 2: DONOR INFORMATION */}
                <div className="bg-[#f8fafc] border border-slate-100 rounded-2xl p-5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 pb-3">Donor Information</h4>
                  <div className="space-y-3.5 text-sm font-medium">
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Blood Type</span>
                      {bloodType ? (
                        <span className="px-2.5 py-0.5 bg-red-50 text-[#870013] text-xs font-bold rounded-md border border-red-100">
                          {bloodType === "NA" ? "Not Available" : bloodType}
                        </span>
                      ) : (
                        <span className="text-slate-800">—</span>
                      )}
                    </div>
                    <div className="flex justify-between items-center py-0.5 border-b border-slate-100/40 pb-2">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Donor Type</span>
                      {donorType ? (
                        <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full border border-emerald-100">
                          {donorType}
                        </span>
                      ) : (
                        <span className="text-slate-800">—</span>
                      )}
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Last Donation</span>
                      <span className="text-slate-800">{formatReviewDate(lastDonationDate)}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic Controls Bottom Actions Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-slate-100">
            <div>
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 bg-white rounded-xl text-sm font-bold hover:bg-slate-50 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <FiArrowLeft className="text-base" /> Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 text-sm font-bold rounded-xl active:scale-95 transition-all cursor-pointer shadow-sm"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {currentStep < 3 ? (
                /* Next Button */
                <button
                  type="button"
                  onClick={handleNextStep}
                  style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
                  className={`px-6 py-2 text-white text-sm font-bold rounded-xl active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-md
                    ${((currentStep === 1 && !isStep1Valid) || (currentStep === 2 && !isStep2Valid)) ? "opacity-50" : "hover:opacity-95"}`}
                >
                  Next <FiArrowRight className="text-base" />
                </button>
              ) : (
                /* Save Donor Button */
                <button
                  type="button"
                  onClick={handleSaveDonor}
                  style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
                  className="px-6 py-2 hover:opacity-95 text-white text-sm font-bold rounded-xl active:scale-95 transition-all cursor-pointer flex items-center gap-2 shadow-md"
                >
                  <FiCheck className="text-base" /> Save Donor
                </button>
              )}
            </div>
          </div>
      </motion.div>
    </div>
  );
}