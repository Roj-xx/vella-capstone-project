import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiCheckCircle,
  FiInfo,
} from "react-icons/fi";

import ApproveDonor from "./ApproveDonor";
import api from "../../../services/api";

// --------------------------------------
// BLOOD TYPE OPTIONS
// --------------------------------------
const bloodTypes = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
  "not_available",
];

// --------------------------------------
// DONOR TYPE OPTIONS
// --------------------------------------
const donorTypes = [
  "Regular",
  "Occasional",
  "First Time",
];

const donorTypeMap = {
  Regular: "regular",
  Occasional: "occasional",
  "First Time": "first_time",
};

export default function EditDonorIncompleteModal({
  isOpen,
  onClose,
  donorData,
  onSave,
}) {
  const [showApproveModal, setShowApproveModal] = useState(false);

  const [formData, setFormData] = useState({
    bloodType: donorData?.bloodType || "",
    donorType: donorData?.donorType || "",
    lastDonation:
      donorData?.lastDonation &&
      donorData.lastDonation !== "No Previous Donation"
        ? donorData.lastDonation
        : "",
  });

  if (!isOpen || !donorData) return null;

  const handleSaveAndApproveRedirect = () => {
    setShowApproveModal(true);
  };

  // --------------------------------------
  // SAFE FULL NAME HANDLING
  // --------------------------------------
  const fullName =
    donorData?.fullName ||
    donorData?.name ||
    donorData?.donorName ||
    "";

  const nameParts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const initials =
    donorData?.initial ||
    (nameParts.length > 1
      ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase()) ||
    "NA";

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-xs"
        />

        {/* Modal Main Frame */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.15 }}
          className="relative bg-white w-full max-w-[540px] rounded-[24px] shadow-2xl overflow-hidden font-sans"
        >
          {/* ================= HEADER ================= */}
          <div className="relative px-6 py-5 border-b border-gray-100">
            <button
              onClick={onClose}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 select-none">
              <div className="w-12 h-12 rounded-full bg-[#870013] flex items-center justify-center text-white text-lg font-black shrink-0 shadow-xs">
                {initials}
              </div>

              <div>
                <h2 className="text-xl font-black text-slate-800 tracking-tight leading-none">
                  Complete Donor Profile
                </h2>
                <p className="mt-1.5 text-xs text-slate-400 font-semibold tracking-tight">
                  {fullName}
                </p>
              </div>
            </div>
          </div>

          {/* ================= BODY ================= */}
          <div className="px-6 py-5 space-y-5">

            {/* BLOOD TYPE */}
            <div>
              <label className="block text-[10px] font-bold tracking-widest uppercase text-slate-400 mb-2 select-none">
                Blood Type <span className="text-red-500">*</span>
              </label>

              <div className="grid grid-cols-4 gap-2">
                {bloodTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        bloodType: type,
                      }))
                    }
                    className={`h-10 rounded-xl border text-sm font-bold transition cursor-pointer
                      ${
                        formData.bloodType === type
                          ? "bg-[#870013] border-[#870013] text-white shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                      }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* DONOR TYPE */}
            <div>
              <label className="block text-[10px] font-bold tracking-widest uppercase text-slate-400 mb-2 select-none">
                Donor Type <span className="text-red-500">*</span>
              </label>

              <div className="grid grid-cols-3 gap-2">
                {donorTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        donorType: type,
                      }))
                    }
                    className={`h-10 rounded-xl border text-xs font-bold transition cursor-pointer
                      ${
                        formData.donorType === type
                          ? "bg-[#870013] border-[#870013] text-white shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                      }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* LAST DONATION */}
            <div>
              <label className="block text-[10px] font-bold tracking-widest uppercase text-slate-400 mb-2 select-none">
                Last Donation Date
                <span className="normal-case tracking-normal text-slate-400 font-medium ml-1">
                  (optional)
                </span>
              </label>

              <input
                type="date"
                value={formData.lastDonation}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    lastDonation: e.target.value,
                  }))
                }
                className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-800 bg-slate-50 outline-none focus:border-slate-300 focus:bg-white transition"
              />
            </div>

            {/* INFO BOX */}
            <div className="flex items-start gap-2.5 rounded-2xl border border-blue-100 bg-blue-50/60 px-4 py-3 select-none">
              <FiInfo className="text-blue-500 w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-blue-700 text-xs font-medium leading-relaxed">
                Completing this profile will submit it for administrator
                verification. A Donor ID will be generated automatically upon
                approval.
              </p>
            </div>
          </div>

          {/* ================= FOOTER ================= */}
          <div className="border-t border-gray-100 px-6 py-4 flex items-center justify-between select-none bg-slate-50/50">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 bg-white hover:bg-slate-50 font-bold text-xs active:scale-97 transition cursor-pointer"
            >
              Cancel
            </button>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleSaveAndApproveRedirect}
                style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
                className="px-4 py-2 hover:opacity-95 text-white font-bold text-xs rounded-xl active:scale-97 transition-all cursor-pointer shadow-md flex items-center gap-1.5"
              >
                <FiCheckCircle />
                Save Changes & Approve
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* APPROVAL MODAL */}
      <AnimatePresence>
        {showApproveModal && (
          <ApproveDonor
            isOpen={showApproveModal}
            onClose={() => setShowApproveModal(false)}
            donorData={{
              ...donorData,
              ...formData,
            }}
            onConfirm={async (data) => {
                try {
                    const payload = {
                      bloodType: data.bloodType || null,
                      donorType:
                        donorTypeMap[data.donorType] ||
                        data.donorType ||
                        null,
                      lastDonationDate:
                        data.lastDonation ||
                        data.lastDonationDate ||
                        null,
                    };

                    await api.patch(
                        `/donor-applications/${donorData.uid}/verify`,
                        payload
                    );

                    setShowApproveModal(false);
                    onClose();

                    if (onSave) {
                        onSave({ ...donorData, ...formData });
                    }

                } catch (error) {
                    console.error(
                        "Failed to verify incomplete donor:",
                        error.response?.data || error
                    );
                }
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}