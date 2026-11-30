import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiPlus, FiUser, FiCalendar, FiPhone, FiCheck, FiAlertTriangle, FiInfo, FiSearch, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import api from "../../../services/api";

// --- CUSTOM LOCAL ASSETS IMPORT ---
import GenderIconImg from "../../../assets/images/Icons/Gender-Icon.png";
import RegionIconImg from "../../../assets/images/Icons/Region-Icon.png";
import LocationIconImg from "../../../assets/images/Icons/Location-Icon.png";
import MunicipalityIconImg from "../../../assets/images/Icons/Municipality-Icon.png";
import BrgyIconImg from "../../../assets/images/Icons/Brngy-Icon.png";
import BloodIconImg from "../../../assets/images/Icons/Blood-Icon.png";
import AddDonor from "../ManageDonors/AddDonor";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// --- "Verified-Gradient" style, shared with AddWalkInParticipant.jsx: FFC3C3 -> FFF9F9 -> F8F8FF ---
const VERIFIED_GRADIENT = "linear-gradient(135deg, #FFC3C3 0%, #FFF9F9 50%, #F8F8FF 100%)";

// --- "incomplete-gradient" style, shared with AddWalkInParticipant.jsx: FFCD8F -> FFF9F0 -> FFFDF5 ---
const INCOMPLETE_GRADIENT = "linear-gradient(135deg, #FFCD8F 0%, #FFF9F0 50%, #FFFDF5 100%)";

const todayLabel = () =>
  new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

// Normalizes donor records from any source (mock registry search, or the
// full/incomplete paths coming back from AddDonor) into one consistent shape.
const normalizeDonor = (donor) => {
  const profile = donor.profile || {};
  const donorInfo = donor.donor || {};

  return {
    id: donor.uid || donorInfo.donorId || null,
    name: profile.fullName || "—",
    avatar: profile.profileImage || profile.photoUrl || null,
    bloodType: donorInfo.bloodType || null,
    donorType: donorInfo.donorType || donorInfo.frequency || null,
    status: donor.status || "verified",
    dob: profile.dateOfBirth || "—",
    gender: profile.gender || "—",
    phone: profile.mobileNumber || "—",
    region: profile.region || "—",
    province: profile.province || "—",
    municipality: profile.municipality || "—",
    barangay: profile.barangay || "—",
    nextEligible: donorInfo.nextEligibleDonationDate || null,
    isIncomplete: false,
    registeredOn: donor.createdAt || null,
    uid: donor.uid || null,
  };
};

// Mirrors ManageDonors' eligibility logic: a donor may donate again once their
// next-eligible date (last donation + 3 months) has passed. Donors with no
// prior donation are immediately eligible.
const toDateValue = (value) => {
  if (!value) return null;
  if (typeof value === "object" && value !== null && typeof value.toDate === "function") return value.toDate();
  if (typeof value === "object" && value !== null && value._seconds !== undefined) return new Date(value._seconds * 1000);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const isEligibleToDonate = (donor) => {
  const eligibleDate = toDateValue(donor?.nextEligible);
  if (!eligibleDate) return true;
  const today = new Date();
  eligibleDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return eligibleDate <= today;
};

// --- SMALL LABELED INFO FIELD (icon + label above value) ---
const InfoField = ({ icon: Icon, iconSrc, label, value }) => (
  <div>
    <div className="flex items-center gap-1.5 mb-0.5">
      {Icon && <Icon className="w-3 h-3 text-slate-400 shrink-0" />}
      {iconSrc && <img src={iconSrc} alt="" className="w-3 h-3 object-contain shrink-0 opacity-70" />}
      <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{label}</label>
    </div>
    <span className="text-xs font-bold text-slate-800 block">{value || "—"}</span>
  </div>
);

// `requiredBloodType` — the blood request's needed type (e.g. "AB+"). Search results are NOT
// restricted to it (so admins can still find/select anyone), but the banner + submit button
// below enforce it once a donor is actually selected.
export default function AddWalkInDonorModal({ isOpen, onClose, onRegisterNewDonor, onAddToQueue, requiredBloodType }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [isAddDonorOpen, setIsAddDonorOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [donors, setDonors] = useState([]);
  const [donorsLoading, setDonorsLoading] = useState(false);

  // Fetches the full donor application object after creating a new donor
  // (AddDonor). AddDonor's `onDonorAdded` only passes `{ name, fullName, data }`,
  // where `data.data` is just the donor doc (no profile). To show all fields,
  // fetch the full application object via `/donor-applications/:uid`
  // (which has profile + donor).
  const fetchNewDonorApplication = async (uid) => {
    if (!uid) return null;
    try {
      const response = await api.get(`/donor-applications/${uid}`);
      if (response.data?.success && response.data.data) {
        return response.data.data;
      }
    } catch (error) {
      console.error("Failed to fetch new donor application:", error);
    }
    return null;
  };

  // Shared handler for after a new donor is registered from AddDonor.
  const handleNewDonorRegistered = async (donor) => {
    const uid = donor?.data?.uid || donor?.uid;
    const fullApplication = uid
      ? await fetchNewDonorApplication(uid)
      : null;
    const source = fullApplication || donor?.data || donor;

    // A donor who just registered today — via either "Save Donor" or "Mark as
    // Incomplete" in AddDonor — hasn't actually been screened for THIS blood
    // request yet. Their form data is complete, but blood type/eligibility here
    // is what they self-reported at registration, not a clinical result, so this
    // always shows as "Incomplete Profile" until real donor screening happens
    // on-site.
    setSelectedDonor(
      normalizeDonor({
        ...source,
        isIncomplete: true,
        registeredOn: todayLabel(),
      })
    );
    setSearchQuery(
      fullApplication?.profile?.fullName ||
      donor?.fullName ||
      donor?.name ||
      ""
    );
    setIsAddDonorOpen(false);
    if (onRegisterNewDonor) onRegisterNewDonor(donor);
  };

  useEffect(() => {
    const fetchDonors = async () => {
      try {
        setDonorsLoading(true);

        const response = await api.get(
          "/donor-applications?status=verified"
        );

        if (response.data?.success) {
          setDonors(response.data.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch donors:", error);
      } finally {
        setDonorsLoading(false);
      }
    };

    if (isOpen) {
      fetchDonors();
    }
  }, [isOpen]);

  const filteredDonors = donors.filter((donor) => {
    const profile = donor.profile || {};
    const donorInfo = donor.donor || {};

    const name = profile.fullName || "";
    const id = donor.uid || donorInfo.donorId || "";
    const phone = profile.mobileNumber || "";

    const matchesSearch =
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phone.includes(searchQuery);

    const matchesBloodType =
      donorInfo.bloodType === requiredBloodType;

    return matchesSearch && matchesBloodType;
  });

  if (!isOpen) return null;


  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setShowDropdown(val.trim() !== "" && !selectedDonor);
  };

  const handleSelectDonor = (donor) => {
    setSelectedDonor(normalizeDonor(donor));
    setSearchQuery(donor.profile?.fullName || "");
    setShowDropdown(false);
  };

  const handleClearSelection = () => {
    setSelectedDonor(null);
    setSearchQuery("");
  };

  const isSearchingWithNoResults = searchQuery.trim() !== "" && filteredDonors.length === 0 && !selectedDonor && !donorsLoading;
  // Only donors whose blood type is actually KNOWN (i.e. not a genuinely-incomplete profile,
  // where blood type hasn't been screened yet) get checked against the request's required type.
  const isBloodTypeMismatch =
    selectedDonor && !selectedDonor.isIncomplete && requiredBloodType && selectedDonor.bloodType !== requiredBloodType;
  const isDonorNotYetEligible = selectedDonor && !selectedDonor.isIncomplete && !isEligibleToDonate(selectedDonor);
  const isDonorEligible = Boolean(selectedDonor) && !selectedDonor.isIncomplete && isEligibleToDonate(selectedDonor) && !isBloodTypeMismatch;

  const initials = selectedDonor
    ? selectedDonor.name
        .trim()
        .split(/\s+/)
        .map((p) => p.charAt(0))
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />

          {/* Modal Window Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative bg-white w-full max-w-[640px] max-h-[90vh] rounded-[28px] shadow-2xl overflow-hidden font-['Google_Sans',_sans-serif] text-slate-700 z-10 flex flex-col"
          >
            {/* Header Area */}
            <div className="p-6 pb-5 flex items-start justify-between border-b border-slate-100 shrink-0">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Add Walk-In Donor</h2>
                <p className="text-xs font-medium text-slate-400 mt-1 leading-relaxed">
                  Search the donor registry and register a verified donor to this blood request.
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-full text-slate-400 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto">
              {/* Blood type restriction banner */}
              {requiredBloodType && (
                <div className="flex items-center gap-2.5 px-4 py-3 bg-red-50/70 border border-red-200 rounded-xl">
                  <FiInfo className="w-4 h-4 shrink-0 text-[#C8102E]" />
                  <p className="text-sm text-slate-600 font-medium">
                    Only <span className="font-black text-[#C8102E]">{requiredBloodType}</span> donors can be registered for this request.
                  </p>
                </div>
              )}

              {/* Search Donor Section */}
              <div className="space-y-2 relative">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                  Search Donor
                </label>
                <div className="relative">
                  <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => !selectedDonor && setShowDropdown(true)}
                    placeholder="Search by name, Donor ID, or mobile number..."
                    className="w-full pl-11 pr-5 py-3.5 bg-slate-50/50 border border-slate-200 rounded-full text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/5 focus:border-[#870013] transition-all"
                  />
                </div>

                {donorsLoading && <p className="text-xs text-slate-400 font-medium px-1">Loading donors...</p>}

                {/* Search Results Dropdown Popover */}
                {showDropdown && filteredDonors.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 shadow-xl rounded-2xl z-20 overflow-hidden p-1.5">
                    {filteredDonors.map((donor) => {
                      const donorData = normalizeDonor(donor);
                      return (
                      <div
                        key={donor.id}
                        onClick={() => handleSelectDonor(donor)}
                        className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#870013] text-white flex items-center justify-center font-black text-xs shrink-0">
                            {(donor.profile?.fullName || "Unknown Donor")
                              .trim()
                              .split(/\s+/)
                              .map((p) => p.charAt(0))
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800">
                              {donor.profile?.fullName || "Unknown Donor"}
                            </h4>
                            <p className="text-[10px] font-medium text-slate-400">
                              {donor.donor?.donorId || ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="bg-rose-50 text-rose-600 text-[9px] font-black px-2 py-0.5 rounded-full">
                            {donorData.bloodType || "—"}
                          </span>
                          <span className="bg-emerald-50 text-emerald-600 text-[9px] font-black px-2 py-0.5 rounded-full">
                            {donorData.status || "Verified"}
                          </span>
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                              isEligibleToDonate(donorData)
                                ? "bg-sky-50 text-sky-600"
                                : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {isEligibleToDonate(donorData) ? "Eligible" : "Not Yet Eligible"}
                          </span>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selected Donor Slot Section */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                  Selected Donor
                </label>

                {!selectedDonor ? (
                  /* Empty Placeholder Box State */
                  <div className="border border-dashed border-slate-200 rounded-2xl py-10 flex flex-col items-center justify-center text-center bg-slate-50/40">
                    <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                      {isSearchingWithNoResults ? (
                        <svg className="w-5 h-5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                          />
                        </svg>
                      ) : (
                        <FiUser className="w-5 h-5 opacity-70" />
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-700">
                      {isSearchingWithNoResults ? "No Matching Donors Found" : "No donor selected"}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">
                      {isSearchingWithNoResults
                        ? "We couldn't find a verified donor matching your search."
                        : "Search and select a verified donor to continue."}
                    </p>
                  </div>
                ) : selectedDonor.isIncomplete ? (
                  /* --- INCOMPLETE PROFILE CARD (blood type not yet screened) --- */
                  <div className="border border-amber-100 bg-white rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-5 flex items-center justify-between gap-3" style={{ background: INCOMPLETE_GRADIENT }}>
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-14 h-14 rounded-full bg-[#C8102E] text-white flex items-center justify-center font-black text-base shadow-sm border-2 border-white">
                            {initials}
                          </div>
                          <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center">
                            <FiAlertTriangle className="w-2.5 h-2.5 text-white" />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-black text-slate-800 leading-tight truncate">{selectedDonor.name}</h3>
                          <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                            Registered on {selectedDonor.registeredOn || todayLabel()}
                          </p>
                          <span className="inline-flex items-center gap-1.5 mt-2 text-[10px] font-bold text-amber-600 bg-amber-100/70 border border-amber-200 px-2.5 py-1 rounded-full">
                            <FiAlertTriangle className="w-3 h-3" /> Incomplete Profile
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={handleClearSelection}
                        className="text-xs font-black text-rose-700 hover:opacity-80 flex items-center gap-1 bg-white px-3 py-1.5 rounded-xl border border-slate-100 shadow-xs cursor-pointer shrink-0"
                      >
                        <FiX className="text-sm stroke-[3]" /> Clear Selection
                      </button>
                    </div>

                    <div className="p-5 border-t border-slate-50 space-y-4">
                      <h4 className="text-[11px] font-black text-slate-800 flex items-center gap-1.5">
                        <span className="w-1 h-3 rounded-full bg-amber-500 inline-block" /> Personal Information
                      </h4>
                      <div className="grid grid-cols-3 gap-y-4 gap-x-2">
                        <InfoField icon={FiUser} label="Full Name" value={selectedDonor.name} />
                        <InfoField icon={FiCalendar} label="Date of Birth" value={selectedDonor.dob} />
                        <InfoField iconSrc={GenderIconImg} label="Gender" value={selectedDonor.gender} />
                        <InfoField icon={FiPhone} label="Mobile Number" value={selectedDonor.phone} />
                        <InfoField iconSrc={RegionIconImg} label="Region" value={selectedDonor.region} />
                        <InfoField iconSrc={LocationIconImg} label="Province" value={selectedDonor.province} />
                        <InfoField iconSrc={MunicipalityIconImg} label="Municipality" value={selectedDonor.municipality} />
                        <InfoField iconSrc={BrgyIconImg} label="Barangay" value={selectedDonor.barangay} />
                      </div>
                    </div>

                    <div className="mx-5 mb-5 flex items-start gap-2.5 px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl">
                      <FiInfo className="w-3.5 h-3.5 mt-0.5 shrink-0 text-blue-500" />
                      <p className="text-xs text-blue-700 font-medium leading-relaxed">
                        Blood type, donor classification, and eligibility will be determined during donor screening.
                      </p>
                    </div>
                  </div>
                ) : (
                  /* --- VERIFIED / EXISTING ACCOUNT CARD (blood type is known — eligibility banner applies) --- */
                  <div className="border border-slate-100 bg-white rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-5 flex items-center justify-between gap-3" style={{ background: VERIFIED_GRADIENT }}>
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="relative shrink-0">
                          {selectedDonor.avatar ? (
                            <img
                              src={selectedDonor.avatar}
                              alt={selectedDonor.name}
                              className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-[#870013] text-white flex items-center justify-center font-black text-base shadow-sm border-2 border-white">
                              {initials}
                            </div>
                          )}
                          <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
                            <FiCheck className="w-2.5 h-2.5 text-white stroke-[3]" />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-black text-slate-800 leading-tight truncate">{selectedDonor.name}</h3>
                          <p className="text-[11px] font-mono font-bold text-slate-400 mt-0.5">{selectedDonor.id}</p>
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            {selectedDonor.bloodType && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-black rounded-full bg-white text-[#C8102E] border border-red-100">
                                <img src={BloodIconImg} alt="" className="w-3 h-3 object-contain" />
                                {selectedDonor.bloodType}
                              </span>
                            )}
                            {selectedDonor.donorType && (
                              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                                {selectedDonor.donorType}
                              </span>
                            )}
                            {selectedDonor.status && (
                              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                                {selectedDonor.status}
                              </span>
                            )}
                            {isDonorNotYetEligible && (
                              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-50 text-amber-600 border border-amber-200">
                                Not Yet Eligible
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={handleClearSelection}
                        className="text-xs font-black text-rose-700 hover:opacity-80 flex items-center gap-1 bg-white px-3 py-1.5 rounded-xl border border-slate-100 shadow-xs cursor-pointer shrink-0"
                      >
                        <FiX className="text-sm stroke-[3]" /> Clear Selection
                      </button>
                    </div>

                    <div className="p-5 border-t border-slate-50 space-y-0">
                      <h4 className="text-[11px] font-black text-slate-800 flex items-center gap-1.5">
                        <span className="w-1 h-3 rounded-full bg-rose-600 inline-block" /> Personal Information
                      </h4>
                      <div className="grid grid-cols-3 gap-y-4 gap-x-2">
                        <InfoField icon={FiUser} label="Full Name" value={selectedDonor.name} />
                        <InfoField icon={FiCalendar} label="Date of Birth" value={selectedDonor.dob} />
                        <InfoField iconSrc={GenderIconImg} label="Gender" value={selectedDonor.gender} />
                        <InfoField icon={FiPhone} label="Mobile Number" value={selectedDonor.phone} />
                        <InfoField iconSrc={RegionIconImg} label="Region" value={selectedDonor.region} />
                        <InfoField iconSrc={LocationIconImg} label="Province" value={selectedDonor.province} />
                        <InfoField iconSrc={MunicipalityIconImg} label="Municipality" value={selectedDonor.municipality} />
                        <InfoField iconSrc={BrgyIconImg} label="Barangay" value={selectedDonor.barangay} />
                      </div>
                    </div>

                    {requiredBloodType && (
                      <div
                        className={`flex items-center gap-2.5 px-4 py-3 border-t ${
                          selectedDonor.bloodType === requiredBloodType
                            ? "bg-emerald-50 border-emerald-100"
                            : "bg-red-50 border-red-100"
                        }`}
                      >
                        {selectedDonor.bloodType === requiredBloodType ? (
                          <FiCheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                        ) : (
                          <FiAlertCircle className="w-4 h-4 shrink-0 text-[#C8102E]" />
                        )}
                        <p
                          className={`text-xs font-bold ${
                            selectedDonor.bloodType === requiredBloodType ? "text-emerald-700" : "text-[#C8102E]"
                          }`}
                        >
                          {selectedDonor.bloodType === requiredBloodType
                            ? "Blood type matched. This donor is eligible for this blood request."
                            : "This donor's blood type does not match the required blood type for this request."}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Donor Not Registered Row */}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <span className="text-xs font-bold text-slate-500">Can't find the donor?</span>
                <div>
                  <button
                    type="button"
                    onClick={() => setIsAddDonorOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 shadow-sm transition-all cursor-pointer"
                  >
                    <FiPlus className="text-sm text-[#C8102E] stroke-[3]" /> Register New Donor
                  </button>
                </div>
              </div>
            </div>

            {/* Action Buttons Footer Row */}
            <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              {selectedDonor?.isIncomplete && (
                <p className="text-xs font-semibold text-amber-600 mr-2 max-w-[200px] leading-snug">
                  This donor has not been screened yet and cannot be added.
                </p>
              )}
              {isDonorNotYetEligible && (
                <p className="text-xs font-semibold text-amber-600 mr-2 max-w-[200px] leading-snug">
                  This donor is not yet eligible to donate (less than 3 months since their last donation).
                </p>
              )}
              <button
                type="button"
                disabled={!isDonorEligible}
                onClick={() => onAddToQueue && isDonorEligible && onAddToQueue(selectedDonor)}
                className={`px-5 py-2.5 text-sm font-bold rounded-xl transition-all shadow-md ${
                  isDonorEligible ? "text-white cursor-pointer hover:opacity-95" : "text-slate-400 bg-slate-200 cursor-not-allowed"
                }`}
                style={isDonorEligible ? { background: RED_GRADIENT } : undefined}
              >
                Add to Attendance Queue
              </button>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>

      <AddDonor
        isOpen={isAddDonorOpen}
        onClose={() => setIsAddDonorOpen(false)}
        onDonorAdded={handleNewDonorRegistered}
        onDonorMarkedIncomplete={handleNewDonorRegistered}
      />
    </>
  );
}