import { useState, useRef, useEffect } from "react";
import { useOutletContext, useLocation } from "react-router-dom"; //updated dahil sa dashboard viewall
import api from "../services/api";
  import { motion, AnimatePresence } from "framer-motion";
  import { FiSearch, FiEye, FiCheck, FiChevronDown, FiChevronRight, FiChevronLeft, FiDownload, FiUpload, FiX } from "react-icons/fi";
  import { HiAdjustmentsHorizontal as HiAdjustments } from "react-icons/hi2";
  import { BiSortAlt2 } from "react-icons/bi";

  // --- IMPORT THE NEW MODALS FROM THE UPDATED FEATURES FOLDER ---
  import AddDonorModal from "../components/modals/ManageDonors/AddDonor";
  import ImportDonorsModal from "../components/modals/ManageDonors/ImportDonors";
  import ViewDonorModal from "../components/modals/ManageDonors/ViewDonorApproved";
  import EditDonorModal from "../components/modals/ManageDonors/EditDonorApproved";
  import ViewPendingDonorModal from "../components/modals/ManageDonors/ViewDonorPending";
  import EditDonorPendingModal from "../components/modals/ManageDonors/EditDonorPending";
  import ViewIncompleteDonorModal from "../components/modals/ManageDonors/ViewDonorIncomplete";
  import ApproveDonor from "../components/modals/ManageDonors/ApproveDonor";
  import RejectDonor from "../components/modals/ManageDonors/RejectDonor";
  import ViewRejectDonorModal from "../components/modals/ManageDonors/ViewDonorRejected";
  import EditDonorRejectedModal from "../components/modals/ManageDonors/EditDonorReject";
  import EditDonorIncompleteModal from "../components/modals/ManageDonors/EditDonorIncomplete";
  import ToastContainer from "../components/toast/ToastContainer";
  import { downloadExport, registrationLabel, titleCase, formatDate as exportFormatDate } from "../lib/exportUtils";
  import { getInitials } from "../lib/nameUtil";

  // --- LOCAL CUSTOM IMAGE ICON IMPORTS ---
  import CheckIcon from "../assets/images/Icons/Check-Icon.png";
  import CrossIcon from "../assets/images/Icons/Cross-Icon.png";
  import EyeIcon from "../assets/images/Icons/Eye-Icon.png";
  import EditIcon from "../assets/images/Icons/EditBlack-Icon.png";
  import MapPinIcon from "../assets/images/Icons/Location-Icon.png"; 
  import PdfIconImg from "../assets/images/Icons/PDF-Icon.png";
  import ExcelIconImg from "../assets/images/Icons/Excel-Icon.png";
  import SampleProfile1 from "../assets/images/SampleProfile1.png";
  import SampleProfile2 from "../assets/images/SampleProfile2.webp";
  import SampleProfile3 from "../assets/images/SampleProfile3.webp";

  // --- DONOR AVATAR — shows the real photo when a donor has one, falls back to the
  // initials badge otherwise (e.g. "Incomplete" donors who haven't uploaded a photo yet) ---
  const DonorAvatar = ({ donor, size = "w-8 h-8" }) => {
    if (donor.photo) {
      return (
        <img
          src={donor.photo}
          alt={donor.name}
          className={`${size} rounded-full object-cover shrink-0 shadow-sm`}
        />
      );
    }
    return (
      <div
        className={`${size} rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm`}
        style={{ background: "linear-gradient(135deg, #6B0101 0%, #870013 51%, #C80017 100%)" }}
      >
        {donor.initial}
      </div>
    );
  };

  export default function ManageDonors() {
    const location = useLocation(); //updated dahil sa dashboard viewall
    const [activeTab, setActiveTab] = useState(location.state?.initialTab || "approved"); //updated dahil sa dashboard viewall
    const [searchQuery, setSearchQuery] = useState(location.state?.initialSearch || "");

    // --- MODAL STATE ---
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedDonor, setSelectedDonor] = useState(null);
    const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
    const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
    const [isViewRejectModalOpen, setIsViewRejectModalOpen] = useState(false);
    const [isEditRejectModalOpen, setIsEditRejectModalOpen] = useState(false);
    const [isEditIncompleteModalOpen, setIsEditIncompleteModalOpen] = useState(false)
    const [isEditPendingModalOpen, setIsEditPendingModalOpen] = useState(false)

    // --- EXPORT SYSTEM STATE ---
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [exportFormat, setExportFormat] = useState("pdf"); // "pdf" | "xlsx"
    const [exportScope, setExportScope] = useState("all"); // "all" | "filtered"

    // Export progress toast — kept separate from the generic toasts[] stack since it
    // needs a live progress bar that updates in place rather than a static message.
    const [isExportToastOpen, setIsExportToastOpen] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportFileName, setExportFileName] = useState("");
    const exportIntervalRef = useRef(null); // holds the ONE active progress interval, if any

    // --- FILTER SYSTEM STATE ---
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [filterStep, setFilterStep] = useState("menu");
    const filterRef = useRef(null);

    const [selectedBloodTypes, setSelectedBloodTypes] = useState([]);
    const [selectedDonorTypes, setSelectedDonorTypes] = useState([]);
    const [selectedEligibilities, setSelectedEligibilities] = useState([]);
    const [selectedAddresses, setSelectedAddresses] = useState([]);

    // --- SORT SYSTEM STATE ---
    const [isSortOpen, setIsSortOpen] = useState(false);
    const [activeSort, setActiveSort] = useState("newest"); 

    // --- PAGINATION STATE ---
    // One extra row fits comfortably once the sidebar collapses and frees up ~200px
    // of horizontal room — but only on the Approved tab; Pending, Incomplete, and
    // Rejected always stay at a fixed 8 regardless of sidebar state.
    const { sidebarCollapsed } = useOutletContext() || {};
    const ROWS_PER_PAGE = activeTab === "approved" ? (sidebarCollapsed ? 9 : 8) : 8;
    const [currentPage, setCurrentPage] = useState(1);
    const sortRef = useRef(null);

    // Close overlays when clicking outside
    useEffect(() => {
      function handleClickOutside(event) {
        if (filterRef.current && !filterRef.current.contains(event.target)) {
          setIsFilterOpen(false);
          setFilterStep("menu");
        }
        if (sortRef.current && !sortRef.current.contains(event.target)) {
          setIsSortOpen(false);
        }
      }
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Clear any in-flight export interval if the page unmounts mid-export
    useEffect(() => {
      return () => {
        if (exportIntervalRef.current) clearInterval(exportIntervalRef.current);
      };
    }, []);

    // --- REAL DONOR DATA ---
    const [approvedData, setApprovedData] = useState([]);
    const [pendingData, setPendingData] = useState([]);
    const [incompleteData, setIncompleteData] = useState([]);
    const [rejectedData, setRejectedData] = useState([]);

    const [isDonorLoading, setIsDonorLoading] = useState(true);
    const [donorLoadError, setDonorLoadError] = useState("");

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

    const getTimestamp = (value) => {
      if (!value) return 0;

      // Firestore Timestamp serialized by the backend
      if (typeof value === "object" && value._seconds) {
        return value._seconds * 1000;
      }

      const timestamp = new Date(value).getTime();

      return Number.isNaN(timestamp) ? 0 : timestamp;
    };

    const formatDateTime = (value) => {
      if (!value) return "";

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return "";
      }

      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    };

    const formatDonorType = (type) => {
      switch (type) {
        case "first_time":
          return "First Time";

        case "occasional":
          return "Occasional";

        case "regular":
          return "Regular";

        default:
          return type || "—";
      }
    };

    const getEligibility = (nextEligible) => {
      if (!nextEligible) {
        return "Eligible";
      }

      let eligibleDate;

      if (
        typeof nextEligible === "object" &&
        nextEligible !== null &&
        typeof nextEligible.toDate === "function"
      ) {
        eligibleDate = nextEligible.toDate();
      } else if (
        typeof nextEligible === "object" &&
        nextEligible !== null &&
        nextEligible._seconds !== undefined
      ) {
        eligibleDate = new Date(
          nextEligible._seconds * 1000
        );
      } else {
        eligibleDate = new Date(nextEligible);
      }

      if (Number.isNaN(eligibleDate.getTime())) {
        return "—";
      }

      const today = new Date();

      eligibleDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);

      return eligibleDate <= today
        ? "Eligible"
        : "Not Yet Eligible";
    };

    const normalizeDonor = (application) => {
      const profile = application?.profile || {};
      const donor = application?.donor || {};
      const donationStats = application?.donationStats || {};

      const fullName =
        profile.fullName || "Unnamed Donor";

      const dateOfBirth =
        profile.dateOfBirth || null;

      const nextEligible =
        donor.nextEligibleDonationDate || null;

      const lastDonation =
        donor.lastDonationDate || null;

      const submittedAt =
        donor.submittedAt || null;

      const verifiedAt =
        donor.verifiedAt || null;

      const timestamp = getTimestamp(
        verifiedAt ||
        submittedAt ||
        application.createdAt
      );

      const rejectedTimestamp = getTimestamp(
        verifiedAt
      );

      return {
        // Backend identity
        uid: application.uid,
        email: application.email || null,

        // Raw backend values
        dateOfBirth,
        lastDonationDate: lastDonation,
        donorType: donor.donorType || null,
        registrationType:
          application.registrationType || null,
        accountStatus:
          application.accountStatus || null,
        donorStatus:
          application.donorStatus || null,

        status:
          application.donorStatus || null,

        createdAt:
          application.createdAt || null,

        dateAdded: submittedAt,

        timestamp,

        // Existing UI naming
        id: donor.donorId || null,

        name: fullName,

        // Stored name parts — surfaced to the edit modals exactly as the user
        // submitted them, so admins never have to re-derive the fields from a
        // joined full name.
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        middleName: profile.middleName || "",
        nameSuffix: profile.nameSuffix || "",

        initial: getInitials(fullName),

        color: "bg-red-900",

        photo:
          profile.profileImage || null,

        bloodType:
          donor.bloodType || null,

        type:
          formatDonorType(donor.donorType),

        eligibility:
          getEligibility(nextEligible),

        lastDonation:
          lastDonation
            ? formatDate(lastDonation)
            : "No Previous Donation",

        nextEligible:
          nextEligible
            ? formatDate(nextEligible)
            : "—",

        total: donationStats.total ?? null,

        drivesJoined: donationStats.drives ?? 0,

        requestsResponded:
          donationStats.requests ?? 0,

        address:
          profile.municipality ||
          profile.barangay ||
          "—",

        dob:
          formatDate(dateOfBirth) ||
          "—",

        gender:
          profile.gender || "—",

        mobile:
          profile.mobileNumber || "—",

        region:
          profile.region || "—",

        province:
          profile.province || "—",

        municipality:
          profile.municipality || "—",

        barangay:
          profile.barangay || "—",

        submittedAt:
          formatDateTime(submittedAt),

        dateRejected:
          rejectedTimestamp
            ? formatDate(rejectedTimestamp)
            : "—",
        reason:
          donor.adminRemarks || "—",

        verifiedBy:
          donor.verifiedBy || null,
        
        verifiedAt: verifiedAt,
      };
    };

      const fetchDonorApplications = async () => {
        try {
          setIsDonorLoading(true);
          setDonorLoadError("");

          const statuses = [
            "verified",
            "pending",
            "incomplete",
            "rejected",
          ];

          const responses = await Promise.all(
            statuses.map((status) =>
              api.get(`/donor-applications?status=${status}`)
            )
          );

          const [
            verifiedResponse,
            pendingResponse,
            incompleteResponse,
            rejectedResponse,
          ] = responses;

          const extractData = (response) => {
            return response.data?.data || [];
          };

          setApprovedData(
            extractData(verifiedResponse).map(normalizeDonor)
          );

          setPendingData(
            extractData(pendingResponse).map(normalizeDonor)
          );

          setIncompleteData(
            extractData(incompleteResponse).map(normalizeDonor)
          );

          setRejectedData(
            extractData(rejectedResponse).map(normalizeDonor)
          );

        } catch (error) {
          console.error(
            "Failed to load donor applications:",
            error.response?.data || error
          );

          setDonorLoadError(
            error.response?.data?.message ||
            "Unable to load donor records."
          );

        } finally {
          setIsDonorLoading(false);
        }
      };

      useEffect(() => {
        fetchDonorApplications();
      }, []);

      // Opens the specific pending donor's view modal when arriving from the Dashboard's
      // "Review" link (which passes the donor's name via navigation state).
      useEffect(() => {
        const reviewDonorName = location.state?.reviewDonorName;
        if (!reviewDonorName) return;
        const match = pendingData.find((donor) => donor.name === reviewDonorName);
        if (match) {
          setSelectedDonor(match);
          setIsViewModalOpen(true);
        }
      }, [location.state]);

    const handleApproveDonor = async (updatedDonor) => {
      if (!selectedDonor?.uid) {
        return;
      }

      try {
        setIsDonorLoading(true);
        setDonorLoadError("");

        // --------------------------------
        // 1. SAVE THE EDITED DONOR DATA
        // --------------------------------

        const donorTypeMap = {
          "First Time": "first_time",
          "Occasional": "occasional",
          "Regular": "regular",
        };

        const lastDonationRaw =
          updatedDonor.lastDonationDate;

        const updatePayload = {
          // Personal Information
          ...((updatedDonor && updatedDonor.firstName && updatedDonor.lastName)
            ? {
                firstName: updatedDonor.firstName,
                lastName: updatedDonor.lastName,
                middleName: updatedDonor.middleName || "",
                nameSuffix: updatedDonor.nameSuffix || "",
              }
            : {}),

          dateOfBirth:
            updatedDonor.dateOfBirth ||
            updatedDonor.dob ||
            null,

          gender:
            updatedDonor.gender === "Male"
              ? "male"
              : updatedDonor.gender === "Female"
                ? "female"
                : updatedDonor.gender ===
                    "Prefer Not to Say"
                  ? "prefer_not_to_say"
                  : updatedDonor.gender &&
                      updatedDonor.gender !== "—"
                    ? updatedDonor.gender
                    : undefined,

          mobileNumber:
            updatedDonor.mobileNumber ||
            updatedDonor.mobile ||
            undefined,

          region: updatedDonor.region || undefined,
          province: updatedDonor.province || undefined,
          municipality:
            updatedDonor.municipality || undefined,
          barangay: updatedDonor.barangay || undefined,

          // Donor Information
          bloodType: updatedDonor.bloodType || undefined,

          donorType:
            donorTypeMap[updatedDonor.donorType] ||
            updatedDonor.donorType ||
            undefined,

          lastDonationDate:
            typeof lastDonationRaw === "string" &&
            lastDonationRaw.trim()
              ? lastDonationRaw
              : undefined,
        };

        await api.put(
          `/donor-applications/${selectedDonor.uid}`,
          updatePayload
        );

        // --------------------------------
        // 2. VERIFY THE UPDATED DONOR
        // --------------------------------

        await api.patch(
          `/donor-applications/${selectedDonor.uid}/verify`,
          {}
        );

        toastDonorApproved(
          updatedDonor.fullName ||
          updatedDonor.name ||
          selectedDonor.name
        );

        setIsApproveModalOpen(false);
        setSelectedDonor(null);

        await fetchDonorApplications();

      } catch (error) {
        console.error(
          "Failed to approve donor:",
          error.response?.data || error
        );

        setDonorLoadError(
          error.response?.data?.message ||
          "Unable to approve donor."
        );

        pushToast(
          "error",
          "Approval failed",
          error.response?.data?.message ||
          error.message ||
          "Unable to approve donor."
        );
      } finally {
        setIsDonorLoading(false);
      }
    };

  const handleRejectDonor = async (rejectedData) => {
    if (!selectedDonor?.uid) {
      return;
    }

    if (!rejectedData?.adminRemarks?.trim()) {
      return;
    }

    try {
      setIsDonorLoading(true);
      setDonorLoadError("");

      await api.patch(
        `/donor-applications/${selectedDonor.uid}/reject`,
        {
          adminRemarks: rejectedData.adminRemarks.trim(),
        }
      );

      toastSubmissionRejected();

      setIsRejectModalOpen(false);
      setSelectedDonor(null);

      await fetchDonorApplications();

    } catch (error) {
      console.error(
        "Failed to reject donor:",
        error.response?.data || error
      );

      setDonorLoadError(
        error.response?.data?.message ||
        "Unable to reject donor."
      );

    } finally {
      setIsDonorLoading(false);
    }
  };

    // --- TOAST NOTIFICATIONS: state + helpers ---
    const [toasts, setToasts] = useState([]);

    const dismissToast = (id) => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    const pushToast = (type, title, message, duration = 5000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      if (duration) {
        setTimeout(() => dismissToast(id), duration);
      }
    };

    // One helper per notification shown in the design, so every modal's success/error
    // path can just call the matching function instead of building the copy each time.
    const toastDonorApproved = (name) =>
      pushToast("success", "Donor approved successfully", (
        <><span className="font-bold text-slate-700">{name}</span> is now a verified donor.</>
      ));

    const toastDonorAdded = (name) =>
      pushToast("success", "Donor added successfully", (
        <><span className="font-bold text-slate-700">{name}</span> has been added to the donor records and verified automatically.</>
      ));

    const toastDonorsImported = (count) =>
      pushToast("success", "Donors imported", (
        <><span className="font-bold text-slate-700">{count}</span> donor{count === 1 ? "" : "s"} added to the donor records and verified automatically.</>
      ));

    const toastDonorUpdated = (name) =>
      pushToast("success", "Donor information updated", (
        <>Changes to <span className="font-bold text-slate-700">{name}</span> have been saved successfully.</>
      ));

    const toastProfileCompleted = (name) =>
      pushToast("success", "Profile completed successfully", (
        <><span className="font-bold text-slate-700">{name}</span> has completed the required donor information and is now a verified donor.</>
      ));

    const toastSubmissionRejected = () =>
      pushToast("error", "Submission rejected", "The donor has been notified to review, correct, and resubmit their profile for verification.");

    const toastDonorRegisteredIncomplete = (name) =>
      pushToast("success", "Donor Registered Successfully", (
        <><span className="font-bold text-slate-700">{name}</span> has been added to Incomplete Profiles. Complete the remaining information before approval.</>
      ));

  const handleOpenViewModal = async (donor) => {
      const dataPackage = {
        ...donor,
        fullName: donor.name,
        donorId: donor.id || "—",
        bloodType: donor.bloodType || "—",
        donorType: donor.type || "—",
        eligibility: donor.eligibility || "—",
        totalDonations: donor.total || 0,
        address: donor.address,
        registrationSource:
          registrationLabel(donor.registrationType),
        registrationType: donor.registrationType || null,
      };

      try {
        if (donor?.uid) {
          const response = await api.get(`/donors/${donor.uid}/donation-history`);
          const donationHistory = response.data?.success ? response.data.data || [] : [];
          setSelectedDonor({ ...dataPackage, donationHistory });
        } else {
          setSelectedDonor({ ...dataPackage, donationHistory: [] });
        }
      } catch (error) {
        console.error("Failed to fetch donor donation history:", error);
        setSelectedDonor({ ...dataPackage, donationHistory: [] });
      }

      setIsViewModalOpen(true);
    };

    // --- OPEN THE EDIT MODAL FOR AN APPROVED DONOR ---
    const handleOpenEditModal = (donor) => {
      const dataPackage = {
        fullName: donor.name,
        donorId: donor.id || "—",
        bloodType: donor.bloodType || "—",
        donorType: donor.type || "—",
        eligibility: donor.eligibility || "—",
        donorEligibilityStatus: donor.eligibility || "—",
        totalDonations: donor.total || 0,
        totalDonationsRecorded: donor.total || 0,
        lastDonation: donor.lastDonation,
        nextEligible: donor.nextEligible,
        address: donor.address,
        ...donor,
      };
      setSelectedDonor(dataPackage);
      setIsEditModalOpen(true);
    };

    // --- PERSIST EDITS FROM THE EDIT MODAL BACK INTO THE TABLE DATA ---
    const handleSaveDonorEdits = async (
      updatedDonor,
      source = "approved"
    ) => {
      if (!selectedDonor?.uid) {
        return;
      }

      try {
        setIsDonorLoading(true);
        setDonorLoadError("");

        const donorTypeMap = {
          "First Time": "first_time",
          "Occasional": "occasional",
          "Regular": "regular",
        };

        const payload = {
          // Personal Information
          ...((updatedDonor && updatedDonor.firstName && updatedDonor.lastName)
            ? {
                firstName: updatedDonor.firstName,
                lastName: updatedDonor.lastName,
                middleName: updatedDonor.middleName || "",
                nameSuffix: updatedDonor.nameSuffix || "",
              }
            : {}),
          dateOfBirth: updatedDonor.dateOfBirth,
          gender:
            updatedDonor.gender === "Male"
              ? "male"
              : updatedDonor.gender === "Female"
                ? "female"
                : updatedDonor.gender ===
                    "Prefer Not to Say"
                  ? "prefer_not_to_say"
                  : updatedDonor.gender,
          mobileNumber: updatedDonor.mobileNumber,
          region: updatedDonor.region,
          province: updatedDonor.province,
          municipality: updatedDonor.municipality,
          barangay: updatedDonor.barangay,

          // Donor Information
          bloodType: updatedDonor.bloodType,
          donorType:
            donorTypeMap[updatedDonor.donorType] ||
            updatedDonor.donorType,
          lastDonationDate:
            updatedDonor.lastDonationDate || null,
        };

        const response = await api.put(
          `/donor-applications/${selectedDonor.uid}`,
          payload
        );

        console.log(
          "Donor updated successfully:",
          response.data
        );

        toastDonorUpdated(
          updatedDonor.fullName ||
          updatedDonor.name ||
          selectedDonor.name
        );

        if (source === "rejected") {
          setIsEditRejectModalOpen(false);
        } else if (source === "pending") {
          setIsEditPendingModalOpen(false);
        } else {
          setIsEditModalOpen(false);
        }

        setSelectedDonor(null);

        await fetchDonorApplications();

      } catch (error) {
        console.error(
          "Failed to update donor:",
          error.response?.data || error
        );

        setDonorLoadError(
          error.response?.data?.message ||
          "Unable to update donor information."
        );

      } finally {
        setIsDonorLoading(false);
      }
    };

    // --- TRIGGERED FROM THE EXPORT MODAL'S "EXPORT RECORDS" BUTTON ---
    const handleStartExport = () => {
      if (exportIntervalRef.current) {
        clearInterval(exportIntervalRef.current);
        exportIntervalRef.current = null;
      }

      setIsExportModalOpen(false);

      const extension = exportFormat === "pdf" ? "pdf" : "xlsx";
      const fileName = `MarSU Donor Registry Report.${extension}`;

      // Which rows to export depends on the chosen scope. "All Donors" uses the
      // full approved registry; "Current Filtered Results" uses the rows matching
      // the active search/filter/sort.
      const source =
        exportScope === "filtered"
          ? filteredApprovedData
          : applySorting(approvedData);

      // Map the normalized donor rows into flat printable values for the report.
      const headers = [
        "Donor ID",
        "Full Name",
        "Blood Type",
        "Gender",
        "Mobile Number",
        "Date of Birth",
        "Address",
        "Registration Source",
        "Account Status",
        "Donor Status",
        "Drive Donations",
        "Request Donations",
        "Total Donations",
        "Date Added",
      ];

      const buildAddress = (donor) =>
        [donor.barangay, donor.municipality, donor.province, donor.region]
          .filter((part) => part && part !== "—")
          .join(", ") || "—";

      const rows = source.map((donor) => [
        donor.id || donor.uid || "—",
        donor.name || "—",
        donor.bloodType || "—",
        titleCase(donor.gender),
        donor.mobile || "—",
        donor.dob || "—",
        buildAddress(donor),
        registrationLabel(donor.registrationType),
        titleCase(donor.accountStatus),
        titleCase(donor.donorStatus),
        donor.drivesJoined ?? 0,
        donor.requestsResponded ?? 0,
        donor.total ?? 0,
        exportFormatDate(donor.dateAdded || donor.createdAt),
      ]);

      const subtitleScope =
        exportScope === "filtered"
          ? "Current filtered results"
          : "Complete approved donor registry";

      // Generate + download the file (client-side, using the data already loaded).
      downloadExport({
        format: exportFormat,
        fileName,
        sheetName: "Donor Registry",
        title: "MarSU Donor Registry Report",
        subtitle: `${subtitleScope} · ${rows.length} donor${
          rows.length === 1 ? "" : "s"
        }`,
        orientation: "landscape",
        headers,
        rows,
      });

      pushToast("success", "Export complete", (
        <><span className="font-bold text-slate-700">{fileName}</span> has been downloaded.</>
      ));
    };

    // --- PERSIST THE COMPLETED PROFILE FROM THE INCOMPLETE EDIT MODAL ---
    // The incomplete-profile modal verifies the donor directly (INCOMPLETE -> VERIFIED);
    // this handler just refreshes the lists and confirms the outcome to the admin.
    const handleProfileCompleted = async (updatedDonor) => {
      toastProfileCompleted(
        updatedDonor?.fullName || updatedDonor?.name || "Donor"
      );
      setIsEditIncompleteModalOpen(false);
      setSelectedDonor(null);

      await fetchDonorApplications();
    };

    // --- SORT RUNTIME LOGIC ---
    const applySorting = (data) => {
      return [...data].sort((a, b) => {
        switch (activeSort) {
          case "newest":
            return b.timestamp - a.timestamp;
          case "oldest":
            return a.timestamp - b.timestamp;
          case "name-az":
            return a.name.localeCompare(b.name);
          case "name-za":
            return b.name.localeCompare(a.name);
          case "blood-type": {
            const bloodA = a.bloodType || "";
            const bloodB = b.bloodType || "";
            return bloodA.localeCompare(bloodB);
          }
          default:
            return 0;
        }
      });
    };

    // --- DATA FLOW LINES ---
    const filteredApprovedData = applySorting(approvedData.filter((donor) => {
      if (selectedBloodTypes.length && !selectedBloodTypes.includes(donor.bloodType)) return false;
      if (selectedDonorTypes.length && !selectedDonorTypes.includes(donor.type)) return false;
      if (selectedEligibilities.length && !selectedEligibilities.includes(donor.eligibility)) return false;
      if (selectedAddresses.length && !selectedAddresses.includes(donor.address)) return false;
      if (searchQuery) {
        return (donor.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || (donor.id || "").toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    }));

    const filteredPendingData = applySorting(pendingData.filter((donor) => {
      if (selectedBloodTypes.length && !selectedBloodTypes.includes(donor.bloodType)) return false;
      if (selectedDonorTypes.length && !selectedDonorTypes.includes(donor.type)) return false;
      if (selectedAddresses.length && !selectedAddresses.includes(donor.address)) return false;
      if (searchQuery) return (donor.name || "").toLowerCase().includes(searchQuery.toLowerCase());
      return true;
    }));

    const filteredIncompleteData = applySorting(incompleteData.filter((donor) => {
      if (selectedAddresses.length && !selectedAddresses.includes(donor.address)) return false;
      if (searchQuery) return (donor.name || "").toLowerCase().includes(searchQuery.toLowerCase());
      return true;
    }));

    const filteredRejectedData = applySorting(rejectedData.filter((donor) => {
      if (selectedBloodTypes.length && !selectedBloodTypes.includes(donor.bloodType)) return false;
      if (selectedDonorTypes.length && !selectedDonorTypes.includes(donor.type)) return false;
      if (selectedAddresses.length && !selectedAddresses.includes(donor.address)) return false;
      if (searchQuery) return (donor.name || "").toLowerCase().includes(searchQuery.toLowerCase());
      return true;
    }));

    const tabs = [
      { id: "approved", label: "Approved Donors", count: filteredApprovedData.length },
      { id: "pending", label: "Pending Donors", count: filteredPendingData.length },
      { id: "incomplete", label: "Incomplete Profiles", count: filteredIncompleteData.length },
      { id: "rejected", label: "Rejected (Needs Correction)", count: filteredRejectedData.length },
    ];

    // --- PAGINATION SLICES ---
    // Whichever tab is active determines the row count driving the page controls; each tab
    // keeps its own full filtered array, we just window into it with .slice() for display.
    const activeFilteredCount =
      activeTab === "approved" ? filteredApprovedData.length :
      activeTab === "pending" ? filteredPendingData.length :
      activeTab === "incomplete" ? filteredIncompleteData.length :
      filteredRejectedData.length;

    const totalPages = Math.max(1, Math.ceil(activeFilteredCount / ROWS_PER_PAGE));
    // Derived, not stored: if a filter/search/tab change shrinks the list, this clamps the
    // displayed page immediately during render — no effect needed to "correct" state after the fact.
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const pageStart = (safeCurrentPage - 1) * ROWS_PER_PAGE;
    const pageEnd = pageStart + ROWS_PER_PAGE;

    const paginatedApprovedData = filteredApprovedData.slice(pageStart, pageEnd);
    const paginatedPendingData = filteredPendingData.slice(pageStart, pageEnd);
    const paginatedIncompleteData = filteredIncompleteData.slice(pageStart, pageEnd);
    const paginatedRejectedData = filteredRejectedData.slice(pageStart, pageEnd);

    const getTypeBadgeStyles = (type) => {
      switch (type) {
        case "Regular": return "bg-emerald-50 text-emerald-600 border border-emerald-100";
        case "Occasional": return "bg-purple-50 text-purple-600 border border-purple-100";
        case "First Time": return "bg-blue-50 text-blue-600 border border-blue-100";
        default: return "bg-gray-50 text-gray-600";
      }
    };

    const displayBloodType = (blood) =>
      blood === "not_available" ? "Not Available" : blood;

    const getEligibilityStyles = (status) => {
      return status === "Eligible"
        ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
        : "bg-amber-50 text-amber-600 border border-amber-100";
    };

    // Multi-select toggle: adds the value if not present, removes it if already selected
    const toggleFilter = (current, setOption, targetValue) => {
      setOption(
        current.includes(targetValue)
          ? current.filter((v) => v !== targetValue)
          : [...current, targetValue]
      );
      setCurrentPage(1);
    };

    const hasActiveFilters = selectedBloodTypes.length > 0 || selectedDonorTypes.length > 0 || selectedEligibilities.length > 0 || selectedAddresses.length > 0;

    const clearAllFilters = () => {
      setSelectedBloodTypes([]);
      setSelectedDonorTypes([]);
      setSelectedEligibilities([]);
      setSelectedAddresses([]);
      setFilterStep("menu");
      setCurrentPage(1);
    };

    // Small helper to render a "N selected" style badge for multi-select rows
    const renderSelectionBadge = (arr) => {
      if (!arr.length) return null;
      return (
        <span className="text-[10px] bg-red-50 text-red-600 font-bold px-1.5 py-0.5 rounded-full">
          {arr.length === 1 ? arr[0] : `${arr.length} selected`}
        </span>
      );
    };

    // Location options mirror whatever municipality/barangay values are actually
    // stored across all donor tabs (e.g. "Boac (Capital)", "Santa Cruz"), so the
    // filter matches the current naming conventions exactly instead of a stale
    // hardcoded list.
    const allDonorRows = [
      ...approvedData,
      ...pendingData,
      ...incompleteData,
      ...rejectedData,
    ];
    const addressOptions = Array.from(
      new Set(
        allDonorRows
          .map((donor) => donor.address)
          .filter((addr) => addr && addr !== "—")
      )
    ).sort((a, b) => a.localeCompare(b));

    const sortOptions = [
      { id: "newest", label: "Newest First" },
      { id: "oldest", label: "Oldest First" },
      { id: "name-az", label: "Name (A-Z)" },
      { id: "name-za", label: "Name (Z-A)" },
      ...(activeTab !== "incomplete" ? [{ id: "blood-type", label: "Blood Type" }] : [])
    ];

    const getActiveSortLabel = () => {
      const opt = sortOptions.find(o => o.id === activeSort);
      return opt ? opt.label : "Sort by";
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="h-full flex flex-col gap-5 min-h-0 font-['Google_Sans',_sans-serif] font-medium max-w-[1440px] mx-auto p-1"
      >
        {/* HEADER META REGION */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-800">Manage Donors</h1>
            <p className="text-slate-400 text-sm mt-0.5 font-medium">
              Manage donor profiles and track completion status
            </p>
          </div>

          {/* CONTROLS RIGHT SIDE */}
          <div className="flex flex-col sm:flex-row gap-3 items-center w-full xl:w-auto">
            <div className="relative w-full sm:w-72">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
              <input
                type="text"
                placeholder={activeTab === "pending" ? "Search pending submissions..." : "Search by name or donor ID..."}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200/80 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] transition-all font-medium"
              />
            </div>
            
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              
              {/* --- FILTER BUTTON + FLYOUT: wrapped in its own relative container so the
                   flyout always anchors to this button, regardless of which other buttons
                   (Export/Add Donor) are present on the current tab --- */}
              <div className="relative" ref={filterRef}>
                <button 
                  onClick={() => {
                    setIsFilterOpen(!isFilterOpen);
                    setIsSortOpen(false);
                    setFilterStep("menu");
                  }}
                  style={{ borderRadius: "100px" }}
                  className={`h-11 px-4 border text-sm font-semibold flex items-center gap-2 shadow-sm transition-all select-none cursor-pointer bg-white hover:bg-slate-50 text-slate-600
                    ${isFilterOpen || hasActiveFilters ? "border-[#870013] ring-2 ring-[#870013]/10 text-[#870013]" : "border-slate-200"}`}
                >
                  <HiAdjustments className={`text-lg ${isFilterOpen || hasActiveFilters ? "text-[#870013]" : "text-slate-400"}`} />
                  <span>Filters</span>
                  <FiChevronDown className={`text-xs transition-transform duration-200 ${isFilterOpen ? "rotate-180" : ""} ${isFilterOpen || hasActiveFilters ? "text-[#870013]" : "text-slate-400"}`} />
                </button>

                {/* NESTED LAYER FILTER FLYOUT DIALOGUE */}
                <AnimatePresence>
                  {isFilterOpen && (
                    <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute left-0 top-full mt-2 w-[220px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden font-medium text-slate-700"
                  >
                    {/* STEP 1: ROOT FILTER DIRECTORY */}
                    {filterStep === "menu" && (
                      <div className="p-1.5 flex flex-col">
                        <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span>Filter by</span>
                          {hasActiveFilters && (
                            <button onClick={clearAllFilters} className="text-red-600 normal-case font-bold hover:underline cursor-pointer">
                              Clear all
                            </button>
                          )}
                        </div>
                        
                        {activeTab !== "incomplete" && (
                          <button onClick={() => setFilterStep("blood")} className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold text-slate-700 cursor-pointer">
                            <span className={selectedBloodTypes.length ? "text-red-600 font-bold" : ""}>Blood Type</span>
                            <div className="flex items-center gap-1.5 text-slate-400">
                              {renderSelectionBadge(selectedBloodTypes)}
                              <FiChevronRight className="text-sm text-slate-300" />
                            </div>
                          </button>
                        )}

                        {activeTab !== "incomplete" && (
                          <button onClick={() => setFilterStep("type")} className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold text-slate-700 cursor-pointer">
                            <span className={selectedDonorTypes.length ? "text-red-600 font-bold" : ""}>Donor Type</span>
                            <div className="flex items-center gap-1.5 text-slate-400">
                              {renderSelectionBadge(selectedDonorTypes)}
                              <FiChevronRight className="text-sm text-slate-300" />
                            </div>
                          </button>
                        )}

                        {activeTab === "approved" && (
                          <button onClick={() => setFilterStep("eligibility")} className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold text-slate-700 cursor-pointer">
                            <span className={selectedEligibilities.length ? "text-red-600 font-bold" : ""}>Eligibility Status</span>
                            <div className="flex items-center gap-1.5 text-slate-400">
                              {renderSelectionBadge(selectedEligibilities)}
                              <FiChevronRight className="text-sm text-slate-300" />
                            </div>
                          </button>
                        )}

                        <button onClick={() => setFilterStep("address")} className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 flex items-center justify-between text-left text-sm font-semibold text-slate-700 cursor-pointer">
                          <span className={selectedAddresses.length ? "text-red-600 font-bold" : ""}>Location</span>
                          <div className="flex items-center gap-1.5 text-slate-400">
                            {renderSelectionBadge(selectedAddresses)}
                            <FiChevronRight className="text-sm text-slate-300" />
                          </div>
                        </button>
                      </div>
                    )}

                    {/* STEP 2: BLOOD TYPE CRITERIA (MULTI-SELECT) */}
                    {filterStep === "blood" && (
                      <div className="p-1.5 flex flex-col">
                        <button onClick={() => setFilterStep("menu")} className="px-2 py-2 text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer border-b border-slate-50 mb-1">
                          <FiChevronLeft /> Blood Type
                        </button>
                        {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bt) => {
                          const isChecked = selectedBloodTypes.includes(bt);
                          return (
                            <button
                              key={bt}
                              onClick={() => toggleFilter(selectedBloodTypes, setSelectedBloodTypes, bt)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                                ${isChecked ? "bg-red-50 text-red-700 font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                            >
                              <span className="flex items-center gap-2">
                                <span className={`w-4 h-4 rounded-[5px] border flex items-center justify-center ${isChecked ? "bg-red-600 border-red-600" : "border-slate-300"}`}>
                                  {isChecked && <FiCheck className="text-white text-[10px] stroke-[3]" />}
                                </span>
                                {bt}
                              </span>
                            </button>
                          );
                        })}
                        {selectedBloodTypes.length > 0 && (
                          <button onClick={() => setFilterStep("menu")} className="mt-1 w-full px-3 py-2 rounded-xl text-center text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer">
                            Done
                          </button>
                        )}
                      </div>
                    )}

                    {/* STEP 3: DONOR TYPE SUB-SELECTOR (MULTI-SELECT) */}
                    {filterStep === "type" && (
                      <div className="p-1.5 flex flex-col">
                        <button onClick={() => setFilterStep("menu")} className="px-2 py-2 text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer border-b border-slate-50 mb-1">
                          <FiChevronLeft /> Donor Type
                        </button>
                        {["Regular", "Occasional", "First Time"].map((dt) => {
                          const isChecked = selectedDonorTypes.includes(dt);
                          return (
                            <button
                              key={dt}
                              onClick={() => toggleFilter(selectedDonorTypes, setSelectedDonorTypes, dt)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                                ${isChecked ? "bg-red-50 text-red-700 font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                            >
                              <span className="flex items-center gap-2">
                                <span className={`w-4 h-4 rounded-[5px] border flex items-center justify-center ${isChecked ? "bg-red-600 border-red-600" : "border-slate-300"}`}>
                                  {isChecked && <FiCheck className="text-white text-[10px] stroke-[3]" />}
                                </span>
                                {dt}
                              </span>
                            </button>
                          );
                        })}
                        {selectedDonorTypes.length > 0 && (
                          <button onClick={() => setFilterStep("menu")} className="mt-1 w-full px-3 py-2 rounded-xl text-center text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer">
                            Done
                          </button>
                        )}
                      </div>
                    )}

                    {/* STEP 4: ELIGIBILITY STATUS SUB-SELECTOR (MULTI-SELECT) */}
                    {filterStep === "eligibility" && (
                      <div className="p-1.5 flex flex-col">
                        <button onClick={() => setFilterStep("menu")} className="px-2 py-2 text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer border-b border-slate-50 mb-1">
                          <FiChevronLeft /> Eligibility Status
                        </button>
                        {["Eligible", "Not Yet Eligible"].map((el) => {
                          const isChecked = selectedEligibilities.includes(el);
                          return (
                            <button
                              key={el}
                              onClick={() => toggleFilter(selectedEligibilities, setSelectedEligibilities, el)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                                ${isChecked ? "bg-red-50 text-red-700 font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                            >
                              <span className="flex items-center gap-2">
                                <span className={`w-4 h-4 rounded-[5px] border flex items-center justify-center ${isChecked ? "bg-red-600 border-red-600" : "border-slate-300"}`}>
                                  {isChecked && <FiCheck className="text-white text-[10px] stroke-[3]" />}
                                </span>
                                {el}
                              </span>
                            </button>
                          );
                        })}
                        {selectedEligibilities.length > 0 && (
                          <button onClick={() => setFilterStep("menu")} className="mt-1 w-full px-3 py-2 rounded-xl text-center text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer">
                            Done
                          </button>
                        )}
                      </div>
                    )}

                    {/* STEP 5: ADDRESS SUB-SELECTOR (MULTI-SELECT) */}
                    {filterStep === "address" && (
                      <div className="p-1.5 flex flex-col">
                        <button onClick={() => setFilterStep("menu")} className="px-2 py-2 text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer border-b border-slate-50 mb-1">
                          <FiChevronLeft /> Location
                        </button>
                        {addressOptions.length === 0 ? (
                          <div className="px-4 py-6 text-center text-sm text-slate-400 font-medium">
                            No donor locations available yet.
                          </div>
                        ) : (
                          addressOptions.map((loc) => {
                          const isChecked = selectedAddresses.includes(loc);
                          return (
                            <button
                              key={loc}
                              onClick={() => toggleFilter(selectedAddresses, setSelectedAddresses, loc)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer
                                ${isChecked ? "bg-red-50 text-red-700 font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                            >
                              <span className="flex items-center gap-2">
                                <span className={`w-4 h-4 rounded-[5px] border flex items-center justify-center ${isChecked ? "bg-red-600 border-red-600" : "border-slate-300"}`}>
                                  {isChecked && <FiCheck className="text-white text-[10px] stroke-[3]" />}
                                </span>
                                {loc}
                              </span>
                            </button>
                          );
                        })
                        )}
                        {selectedAddresses.length > 0 && (
                          <button onClick={() => setFilterStep("menu")} className="mt-1 w-full px-3 py-2 rounded-xl text-center text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer">
                            Done
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
              </div>

              {/* --- SORT BY SELECTION REGION --- */}
              <div className="relative" ref={sortRef}>
                <button 
                  onClick={() => {
                    setIsSortOpen(!isSortOpen);
                    setIsFilterOpen(false);
                  }}
                  style={{ borderRadius: "100px" }}
                  className={`h-11 px-4 bg-white border text-sm text-slate-600 font-semibold flex items-center gap-2 shadow-sm hover:bg-slate-50 transition-all cursor-pointer select-none whitespace-nowrap
                    ${isSortOpen || activeSort !== "newest" ? "border-[#870013] ring-2 ring-[#870013]/10 text-[#870013]" : "border-slate-200"}`}
                >
                  <BiSortAlt2 className={`text-lg ${isSortOpen || activeSort !== "newest" ? "text-[#870013]" : "text-slate-400"}`} />
                  <span>{getActiveSortLabel()}</span>
                  <FiChevronDown className={`text-xs ml-0.5 transition-transform ${isSortOpen ? "rotate-180" : ""} ${isSortOpen || activeSort !== "newest" ? "text-[#870013]" : "text-slate-400"}`} />
                </button>

                <AnimatePresence>
                  {isSortOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-full mt-2 w-[180px] bg-white border border-slate-200 rounded-2xl shadow-xl z-50 py-4 px-2 flex flex-col font-medium text-slate-700"
                    >
                      <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Sort by
                      </div>
                      {sortOptions.map((option) => (
                        <button
                          key={option.id}
                          onClick={() => {
                            setActiveSort(option.id);
                            setIsSortOpen(false);
                            setCurrentPage(1);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors
                            ${activeSort === option.id ? "bg-red-50/60 text-red-600 font-bold" : "hover:bg-slate-50 text-slate-600"}`}
                        >
                          <span>{option.label}</span>
                          {activeSort === option.id && <FiCheck className="text-red-600 text-sm stroke-[3]" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* --- EXPORT BUTTON --- */}
              {activeTab === "approved" && (
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)", borderRadius: "100px" }}
                  className="h-11 px-5 hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiDownload className="text-base" />
                  Export
                </button>
              )}

              {/* --- IMPORT DONORS BUTTON --- */}
              {activeTab === "approved" && (
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="h-11 px-5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  <FiUpload className="text-base" />
                  Import donors
                </button>
              )}

              {/* --- ADD DONOR BUTTON --- */}
              {activeTab === "approved" && (
                <button 
                  onClick={() => setIsAddModalOpen(true)}
                  style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)", borderRadius: "100px" }}
                  className="h-11 px-5 hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
                >
                  <span className="text-base font-light">+</span> Add Donor
                </button>
              )}
            </div>
          </div>
        </div>

        {/* FILTER TABS NAVIGATION ROW */}
        <div className="flex flex-wrap items-end gap-1 border-b border-slate-100 relative">
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setCurrentPage(1);
                  setIsFilterOpen(false);
                  setIsSortOpen(false);
                  setFilterStep("menu");
                }}
                className={`relative px-5 py-3 transition-colors duration-200 flex items-center gap-2.5 cursor-pointer text-sm select-none outline-none
                  ${isSelected ? "text-white font-bold" : "text-slate-500 hover:text-slate-900 font-semibold bg-transparent"}`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeTabPill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
                    className="absolute inset-0 rounded-t-[12px] rounded-b-none z-0"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-bold transition-colors duration-200
                  ${isSelected ? "bg-white text-gray-900" : "bg-slate-100 text-slate-500"}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* SUB-BANNER HELPERS */}
        <AnimatePresence mode="wait">
          {activeTab === "pending" && (
            <motion.div key="p-a" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-2 text-amber-600 text-xs font-semibold px-1">
              <span className="w-4 h-4 rounded-full border border-amber-500 flex items-center justify-center text-[10px] font-bold font-mono">!</span>
              Submitted donor profiles awaiting administrator verification. Review each submission before approving or rejecting.
            </motion.div>
          )}
          {activeTab === "incomplete" && (
            <motion.div key="i-a" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-2 text-orange-500 text-xs font-semibold px-1">
              <span className="w-4 h-4 rounded-full border border-orange-400 flex items-center justify-center text-[10px] font-bold font-mono">!</span>
              Registered users who have completed their basic profile but still need to complete their donor profile before verification.
            </motion.div>
          )}
          {activeTab === "rejected" && (
            <motion.div key="r-a" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-2 text-red-500 text-xs font-semibold px-1">
              <span className="w-4 h-4 rounded-full border border-red-400 flex items-center justify-center text-[10px] font-bold font-mono">!</span>
              Donor profiles requiring corrections before they can be resubmitted for administrator verification.
            </motion.div>
          )}
          {activeTab === "approved" && (
            <motion.div key="a-a" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="flex items-center gap-2 text-emerald-600 text-xs font-semibold px-1">
              <span className="w-4 h-4 rounded-full border border-emerald-500 flex items-center justify-center text-[10px] font-bold">✓</span>
              Verified donor profiles ready for participation.
            </motion.div>
          )}
        </AnimatePresence>

        {/* TABLE WORKSPACE CONTAINER */}
        <div className="h-[542px] flex flex-col bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.015)] overflow-hidden">
          <div className="flex-1 overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFC] text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-slate-100 shadow-[0_1px_0_rgba(15,23,42,0.04)]">
                  {activeTab === "pending" && (
                    <>
                      <th className="py-4 px-6 font-bold">Full Name</th>
                      <th className="py-4 px-4 font-bold">Address</th>
                      <th className="py-4 px-4 font-bold text-center">Blood Type</th>
                      <th className="py-4 px-4 font-bold text-center">Donor Type</th>
                      <th className="py-4 px-4 font-bold">Last Donation</th>
                      <th className="py-4 px-4 font-bold">Date Submitted</th>
                      <th className="py-4 px-4 font-bold text-center">Status</th>
                      <th className="py-4 px-6 font-bold text-center">Actions</th>
                    </>
                  )}
                  {activeTab === "incomplete" && (
                    <>
                      <th className="py-4 px-6 font-bold">Full Name</th>
                      <th className="py-4 px-4 font-bold">Address</th>
                      <th className="py-4 px-4 font-bold">Date of Birth</th>
                      <th className="py-4 px-4 font-bold">Gender</th>
                      <th className="py-4 px-4 font-bold">Mobile Number</th>
                      <th className="py-4 px-4 font-bold text-center">Status</th>
                      <th className="py-4 px-6 font-bold text-center">Actions</th>
                    </>
                  )}
                  {activeTab === "rejected" && (
                    <>
                      <th className="py-4 px-6 font-bold">Full Name</th>
                      <th className="py-4 px-4 font-bold">Address</th>
                      <th className="py-4 px-4 font-bold text-center">Blood Type</th>
                      <th className="py-4 px-4 font-bold text-center">Donor Type</th>
                      <th className="py-4 px-4 font-bold">Date Rejected</th>
                      <th className="py-4 px-4 font-bold">Rejection Reason</th>
                      <th className="py-4 px-4 font-bold text-center">Status</th>
                      <th className="py-4 px-6 font-bold text-center">Actions</th>
                    </>
                  )}
                  {activeTab === "approved" && (
                    <>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-8 font-bold whitespace-nowrap`}>Donor ID</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-4 font-bold`}>Full Name</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-4 font-bold`}>Address</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-4 font-bold text-center`}>Blood<br />Type</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-4 font-bold text-center`}>Donor Type</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-4 font-bold text-center`}>Eligibility</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-4 font-bold`}>Last<br />Donation</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-2 font-bold`}>Next<br />Eligible</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-2 font-bold text-center`}>Donations</th>
                      <th className={`${sidebarCollapsed ? "py-1" : "py-2.5"} px-3 font-bold text-center`}>Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              
              <tbody className="divide-y divide-slate-100 text-sm text-slate-600 font-medium">
                
  {/* VIEW 1: APPROVED TAB */}
                {activeTab === "approved" && (
                  paginatedApprovedData.length > 0 ? (
                    paginatedApprovedData.map((donor) => (
                      <tr key={donor.id} className="hover:bg-slate-50/40 transition-colors">
                        <td className="py-2 px-6 text-slate-400 font-mono text-xs whitespace-nowrap">{donor.id}</td>
                        <td className="py-2 px-4 font-semibold text-slate-700">
                          <div className="flex items-center gap-3">
                            <DonorAvatar donor={donor} />
                            <span className="truncate block">{donor.name}</span>
                          </div>
                        </td>
                        <td className="py-2 px-4 text-slate-500 text-xs">
                          <span className="flex items-center gap-1 font-medium">
                            <img src={MapPinIcon} alt="Map Pin" className="w-3.5 h-3.5 object-contain shrink-0" /> {donor.address}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-black bg-red-50 text-red-600 border border-red-50/60">{displayBloodType(donor.bloodType)}</span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getTypeBadgeStyles(donor.type)}`}>{donor.type}</span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getEligibilityStyles(donor.eligibility)}`}>{donor.eligibility}</span>
                        </td>
                        <td className="py-2 px-4 text-slate-400 text-xs">{donor.lastDonation}</td>
                        <td className="py-2 px-2 text-slate-400 text-xs">{donor.nextEligible}</td>
                        <td className="py-2 px-2 text-center font-bold text-slate-700">{donor.total}</td>
                        <td className="py-2 px-3">
                          <div className="flex items-center justify-center gap-4 text-slate-400">
                            {/* ATTACHED THE CLICK HANDLER HERE */}
                            <button 
                              onClick={() => handleOpenViewModal(donor)} 
                              className="hover:text-slate-700 transition-colors cursor-pointer"
                            >
                              <FiEye className="text-base" />
                            </button>
                            <button
                              onClick={() => handleOpenEditModal(donor)}
                              className="hover:text-slate-700 transition-colors cursor-pointer"
                            >
                              <img src={EditIcon} alt="Edit-Icon" className="w-4 h-4 object-contain" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="10" className="py-12 text-center text-sm text-slate-400 font-medium">
                        No approved donors match the selected criteria.
                      </td>
                    </tr>
                  )
                )}

                {/* VIEW 2: PENDING TAB */}
                {activeTab === "pending" && (
                  paginatedPendingData.length > 0 ? (
                    paginatedPendingData.map((donor) => (
                      <tr key={`${donor.name}-${donor.timestamp}`} className="hover:bg-slate-50/40 transition-colors">
                        <td className="py-2 px-6 font-semibold text-slate-700">
                          <div className="flex items-center gap-3">
                            <DonorAvatar donor={donor} />
                            <span className="truncate block">{donor.name}</span>
                          </div>
                        </td>
                        <td className="py-2 px-4 text-slate-600 text-xs">
                          <span className="flex items-center gap-1">
                            <img src={MapPinIcon} alt="Map Pin" className="w-3.5 h-3.5 object-contain shrink-0" /> {donor.address}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-black bg-red-50 text-red-600 border border-red-50/60">{displayBloodType(donor.bloodType)}</span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getTypeBadgeStyles(donor.type)}`}>{donor.type}</span>
                        </td>
                        <td className="py-2 px-4 text-slate-400 text-xs">{donor.lastDonation}</td>
                        <td className="py-2 px-4 text-slate-500 text-xs">
                          {formatDate(donor.dateAdded) || "—"}
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className="inline-flex flex-col items-center leading-tight px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-600 border border-amber-100">
                            <span>{titleCase(donor.status).split(" ")[0]}</span>
                            <span>{titleCase(donor.status).split(" ").slice(1).join(" ")}</span>
                          </span>
                        </td>
                        <td className="py-2 px-6">
                          <div className="flex items-center justify-center gap-4">
                            {/* VIEW MODAL ACTION */}
                            <button 
                              onClick={() => handleOpenViewModal(donor)}
                              className="opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <img src={EyeIcon} alt="Eye-Icon" className="w-5 h-5 object-contain" />
                            </button>
                            
                            {/* APPROVE MODAL ACTION */}
                            <button 
                              onClick={() => {
                                setSelectedDonor(donor);
                                setIsApproveModalOpen(true);
                              }}
                              className="opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <img src={CheckIcon} alt="Check-Icon" className="w-5 h-5 object-contain" />
                            </button>
                            
                            {/* REJECT MODAL ACTION */}
                            <button 
                              onClick={() => {
                                setSelectedDonor(donor);
                                setIsRejectModalOpen(true);
                              }}
                              className="opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <img src={CrossIcon} alt="Cross-Icon" className="w-5 h-5 object-contain" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-sm text-slate-400 font-medium">
                        No pending applications match the selected criteria.
                      </td>
                    </tr>
                  )
                )}

                {/* VIEW 3: INCOMPLETE TAB */}
                {activeTab === "incomplete" && (
                  paginatedIncompleteData.length > 0 ? (
                    paginatedIncompleteData.map((donor) => (
                      <tr key={`${donor.name}-${donor.timestamp}`} className="hover:bg-slate-50/40 transition-colors">
                        <td className="py-2.5 px-6 font-semibold text-slate-700">
                          <div className="flex items-center gap-3">
                            <DonorAvatar donor={donor} />
                            <span className="truncate block">{donor.name}</span>
                          </div>
                        </td>
                        <td className="py-4.5 px-4 text-slate-600 text-xs flex items-center gap-1">
                          <img src={MapPinIcon} alt="Map Pin" className="w-3.5 h-3.5 object-contain shrink-0" /> {donor.address}
                        </td>
                        <td className="py-2 px-4 text-slate-400 text-xs">{donor.dob}</td>
                        <td className="py-2 px-4 text-slate-600 text-xs">{titleCase(donor.gender)}</td>
                        <td className="py-2 px-4 text-slate-500 font-mono text-xs">{donor.mobile}</td>
                        <td className="py-2 px-4 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-500 border border-orange-100">{titleCase(donor.status)}</span>
                        </td>
                        <td className="py-2 px-6">
                          <div className="flex items-center justify-center gap-4 text-slate-400">
                            <button
                              onClick={() => handleOpenViewModal(donor)}
                              className="hover:text-slate-700 transition-colors cursor-pointer"
                            >
                              <FiEye className="text-base" />
                            </button>
                            <button 
                              onClick={() => {
                                setSelectedDonor(donor);
                                setIsEditIncompleteModalOpen(true); // Triggers your complete profile edit modal
                              }}
                              className="hover:text-slate-700 transition-colors cursor-pointer"
                            >
                              <img src={EditIcon} alt="Edit-Icon" className="w-4 h-4 object-contain" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-sm text-slate-400 font-medium">
                        No incomplete profiles match the selected criteria.
                      </td>
                    </tr>
                  )
                )}

                {/* VIEW 4: REJECTED TAB */}
                {activeTab === "rejected" && (
                  paginatedRejectedData.length > 0 ? (
                    paginatedRejectedData.map((donor) => (
                      <tr key={`${donor.name}-${donor.timestamp}`} className="hover:bg-slate-50/40 transition-colors">
                        <td className="py-2 px-6 font-semibold text-slate-700">
                          <div className="flex items-center gap-3">
                            <DonorAvatar donor={donor} />
                            <span className="truncate block">{donor.name}</span>
                          </div>
                        </td>
                        <td className="py-2 px-4 text-slate-600 text-xs">
                          <span className="flex items-center gap-1">
                            <img src={MapPinIcon} alt="Map Pin" className="w-3.5 h-3.5 object-contain shrink-0" /> {donor.address}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-black bg-red-50 text-red-600 border border-red-50/60">{displayBloodType(donor.bloodType)}</span>
                        </td>
                        <td className="py-2 px-4 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getTypeBadgeStyles(donor.type)}`}>{donor.type}</span>
                        </td>
                        <td className="py-2 px-4 text-slate-500 text-xs">
                          <span className="block font-semibold text-slate-600">
                            {donor.dateRejected || "—"}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-red-600/80 text-xs max-w-[220px] truncate" title={donor.reason}>{donor.reason}</td>
                        <td className="py-2 px-4 text-center">
                          <span className="inline-flex flex-col items-center leading-tight px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-500 border border-red-100">
                            <span>
                              {titleCase(donor.status || "Rejected").split(" ")[0]}
                            </span>
                            <span>
                              {titleCase(donor.status || "Rejected")
                                .split(" ")
                                .slice(1)
                                .join(" ")}
                            </span>
                          </span>
                        </td>
                        <td className="py-2 px-6">
  <div className="flex items-center justify-center gap-4 text-slate-400">
    <button
      onClick={async () => {
        try {
          const response = await api.get(
            `/donor-applications/${donor.uid}`
          );

          setSelectedDonor({
            ...donor,
            ...response.data.data,
          });

          setIsViewRejectModalOpen(true);
        } catch (error) {
          console.error("Failed to fetch rejected donor details:", error);
        }
      }}
      className="hover:text-slate-700 transition-colors cursor-pointer"
    >
      <FiEye className="text-base" />
    </button>
    <button 
      onClick={() => {
        setSelectedDonor(donor);
        setIsEditRejectModalOpen(true); // <-- ADD THIS TO OPEN YOUR NEW EDIT MODAL
      }}
      className="hover:text-slate-700 transition-colors cursor-pointer"
    >
      <img src={EditIcon} alt="Edit-Icon" className="w-4 h-4 object-contain" />
    </button>
  </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-sm text-slate-400 font-medium">
                        No rejected applications match the selected criteria.
                      </td>
                    </tr>
                  )
                )}

              </tbody>
            </table>
          </div>

          {/* PAGINATION FOOTER */}
          <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-100">
            <p className="text-xs text-slate-400 font-medium">
              Showing {activeFilteredCount === 0 ? 0 : pageStart + 1}–{Math.min(pageEnd, activeFilteredCount)} of {activeFilteredCount} donors
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                disabled={safeCurrentPage === 1}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
              >
                <FiChevronLeft className="text-sm" />
              </button>
              <span className="text-xs font-bold text-slate-600 tabular-nums px-1">
                Page {safeCurrentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                disabled={safeCurrentPage === totalPages}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
              >
                <FiChevronRight className="text-sm" />
              </button>
            </div>
          </div>
        </div>

        {/* Mounted only while open, so every import starts from a clean screen. */}
        {isImportModalOpen && (
          <ImportDonorsModal
            isOpen
            onClose={() => setIsImportModalOpen(false)}
            onImported={async (count) => {
              toastDonorsImported(count);
              await fetchDonorApplications();
            }}
            onDonorsChanged={fetchDonorApplications}
          />
        )}

  {/* --- ADD DONOR MODAL CONTAINER --- */}
        <AnimatePresence>
          {isAddModalOpen && (
            <AddDonorModal 
              isOpen={isAddModalOpen} 
              onClose={() => setIsAddModalOpen(false)}
              onDonorAdded={async (donor) => {
                toastDonorAdded(donor?.name || "New donor");
                setIsAddModalOpen(false);

                await fetchDonorApplications();
              }}
              onDonorMarkedIncomplete={(donor) => {
                toastDonorRegisteredIncomplete(donor?.fullName || donor?.name || "New donor");
                setIsAddModalOpen(false);
              }}
            />
          )}
        </AnimatePresence>


  {/* --- VIEW DONORS MODAL CONTAINER (APPROVED VS PENDING VS INCOMPLETE) --- */}
        <AnimatePresence>
          {isViewModalOpen && activeTab === "pending" ? (
  <ViewPendingDonorModal
      isOpen={isViewModalOpen}
      donorData={selectedDonor}

      onClose={() => {
          setIsViewModalOpen(false);
          setSelectedDonor(null);
      }}

onApprove={(donor) => {
    setIsViewModalOpen(false);

    setTimeout(() => {
        setSelectedDonor(donor);
        setIsApproveModalOpen(true);
    }, 150);
}}

onReject={(donor) => {
    setIsViewModalOpen(false);

    setTimeout(() => {
        setSelectedDonor(donor);
        setIsRejectModalOpen(true);
    }, 150);
}}

onEdit={(donor) => {
    setIsViewModalOpen(false);

    setTimeout(() => {
        setSelectedDonor(donor);
        setIsEditPendingModalOpen(true);
    }, 150);
}}
  />
          ) : isViewModalOpen && activeTab === "incomplete" ? (

<ViewIncompleteDonorModal
    isOpen={isViewModalOpen}
    donorData={selectedDonor}

    onClose={() => {
        setIsViewModalOpen(false);
        setSelectedDonor(null);
    }}

    onCompleteProfile={(donor) => {
        setIsViewModalOpen(false);

        setTimeout(() => {
            setSelectedDonor(donor);
            setIsEditIncompleteModalOpen(true);
        }, 150);
    }}
/>
          ) : isViewModalOpen && (
  <ViewDonorModal
      isOpen={isViewModalOpen}
      donorData={selectedDonor}

      onClose={() => {
          setIsViewModalOpen(false);
          setSelectedDonor(null);
      }}

  onEditClick={(donor) => {
      setIsViewModalOpen(false);

      setTimeout(() => {
          setSelectedDonor(donor);
          setIsEditModalOpen(true);
      }, 150);
  }}
  />
          )}
        </AnimatePresence>

        {/* --- EDIT APPROVED DONOR MODAL CONTAINER --- */}
        <AnimatePresence>
          {isEditModalOpen && (
            <EditDonorModal
              isOpen={isEditModalOpen}
              onClose={() => {
                setIsEditModalOpen(false);
                setSelectedDonor(null);
              }}
              donorData={selectedDonor}
              onSave={handleSaveDonorEdits}
            />
          )}
        </AnimatePresence>



        {/* --- EDIT INCOMPLETE DONOR MODAL CONTAINER --- */}
        {/* --- INCOMPLETE DONOR PROFILE EDIT MODAL CONTAINER --- */}
        <AnimatePresence>
          {isEditIncompleteModalOpen && (
            <EditDonorIncompleteModal
              isOpen={isEditIncompleteModalOpen}
              onClose={() => {
                setIsEditIncompleteModalOpen(false);
                setSelectedDonor(null);
              }}
              donorData={selectedDonor}
              onSave={handleProfileCompleted}
            />
          )}
        </AnimatePresence>

        {/* --- PENDING DONOR EDIT MODAL CONTAINER --- */}
        <AnimatePresence>
          {isEditPendingModalOpen && (
            <EditDonorPendingModal
              isOpen={isEditPendingModalOpen}
              onClose={() => {
                setIsEditPendingModalOpen(false);
                setSelectedDonor(null);
              }}
              donorData={selectedDonor}
              onSave={(updatedDonor) =>
                handleSaveDonorEdits(updatedDonor, "pending")
              }
            />
          )}
        </AnimatePresence>

        {/* --- APPROVE DONOR MODAL CONTAINER --- */}
        <AnimatePresence>
          {isApproveModalOpen && (
            <ApproveDonor
              isOpen={isApproveModalOpen}
              onClose={() => {
                setIsApproveModalOpen(false);
                setSelectedDonor(null);
              }}
              donorData={selectedDonor}
              onConfirm={handleApproveDonor}
            />
          )}
        </AnimatePresence>

        {/* --- REJECT DONOR MODAL CONTAINER --- */}
        <AnimatePresence>
          {isRejectModalOpen && (
            <RejectDonor
              isOpen={isRejectModalOpen}
              onClose={() => {
                setIsRejectModalOpen(false);
                setSelectedDonor(null);
              }}
              donorData={selectedDonor}
              onConfirm={handleRejectDonor}
            />
          )}
        </AnimatePresence>

{/* --- REJECTED DONOR DETAILS VIEW MODAL CONTAINER --- */}
<AnimatePresence>
  {isViewRejectModalOpen && (
    <ViewRejectDonorModal
      isOpen={isViewRejectModalOpen}
      donorData={selectedDonor}

      onClose={() => {
        setIsViewRejectModalOpen(false);
        setSelectedDonor(null);
      }}

onEditInformation={(donor) => {
    setIsViewRejectModalOpen(false);

    setTimeout(() => {
        setSelectedDonor(donor);
        setIsEditRejectModalOpen(true);
    }, 150);
}}
    />
  )}
</AnimatePresence>

        {/* --- REJECTED DONOR EDIT WRAPPER MODAL CONTAINER --- */}
        <AnimatePresence>
          {isEditRejectModalOpen && (
            <EditDonorRejectedModal
              isOpen={isEditRejectModalOpen}

              onClose={() => {
                setIsEditRejectModalOpen(false);
                setSelectedDonor(null);
              }}

              donorData={selectedDonor}

              onSave={(updatedDonor) =>
                handleSaveDonorEdits(
                  updatedDonor,
                  "rejected"
                )
              }

              onApprove={handleApproveDonor}
            />
          )}
        </AnimatePresence>

        {/* --- EXPORT DONOR RECORDS MODAL --- */}
        <AnimatePresence>
          {isExportModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4"
              onClick={() => setIsExportModalOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full max-w-[440px] rounded-3xl shadow-2xl overflow-hidden font-['Google_Sans',_sans-serif]"
              >
                {/* HEADER */}
                <div className="flex items-start justify-between px-6 pt-6 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">Export Donor Records</h2>
                    <p className="text-sm text-slate-400 mt-0.5 font-medium">Generate and download a donor registry report.</p>
                  </div>
                  <button
                    onClick={() => setIsExportModalOpen(false)}
                    className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
                  >
                    <FiX className="text-xl" />
                  </button>
                </div>

                {/* EXPORT FORMAT */}
                <div className="px-6">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Export Format</p>
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={() => setExportFormat("pdf")}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer
                        ${exportFormat === "pdf" ? "border-red-600 bg-red-50/40" : "border-slate-200 hover:bg-slate-50"}`}
                    >
                      <img src={PdfIconImg} alt="PDF" className="w-9 h-9 object-contain shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-slate-800">PDF <span className="text-slate-400 font-medium">.pdf</span></p>
                        <p className="text-xs text-slate-400 font-medium">Best for printing and official documentation.</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setExportFormat("xlsx")}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer
                        ${exportFormat === "xlsx" ? "border-emerald-600 bg-emerald-50/40" : "border-slate-200 hover:bg-slate-50"}`}
                    >
                      <img src={ExcelIconImg} alt="Excel" className="w-9 h-9 object-contain shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-slate-800">Excel <span className="text-slate-400 font-medium">.xlsx</span></p>
                        <p className="text-xs text-slate-400 font-medium">Best for record keeping and spreadsheet analysis.</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* EXPORT SCOPE */}
                <div className="px-6 mt-5">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Export Scope</p>
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={() => setExportScope("all")}
                      className={`w-full flex items-start gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer
                        ${exportScope === "all" ? "border-red-600 bg-red-50/40" : "border-slate-200 hover:bg-slate-50"}`}
                    >
                      <span className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${exportScope === "all" ? "border-red-600" : "border-slate-300"}`}>
                        {exportScope === "all" && <span className="w-2 h-2 rounded-full bg-red-600" />}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-800">All Donors</p>
                        <p className="text-xs text-slate-400 font-medium">Export the complete approved donor registry.</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setExportScope("filtered")}
                      className={`w-full flex items-start gap-3 px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer
                        ${exportScope === "filtered" ? "border-red-600 bg-red-50/40" : "border-slate-200 hover:bg-slate-50"}`}
                    >
                      <span className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${exportScope === "filtered" ? "border-red-600" : "border-slate-300"}`}>
                        {exportScope === "filtered" && <span className="w-2 h-2 rounded-full bg-red-600" />}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-800">Current Filtered Results</p>
                        <p className="text-xs text-slate-400 font-medium">Exports only the donors matching the active search and filters.</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* FOOTER ACTIONS */}
                <div className="flex items-center justify-end gap-3 px-6 py-6 mt-2">
                  <button
                    onClick={() => setIsExportModalOpen(false)}
                    style={{ borderRadius: "100px" }}
                    className="px-5 py-2.5 border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleStartExport}
                    style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)", borderRadius: "100px" }}
                    className="px-5 py-2.5 hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap"
                  >
                    <FiDownload className="text-base" />
                    Export Records
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* --- TOAST NOTIFICATIONS (bottom-right stack) — export progress card + regular toasts share one stack --- */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast}>
          <AnimatePresence>
            {isExportToastOpen && (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 24 }}
                className="pointer-events-auto w-full sm:w-[380px] bg-white border border-slate-100 rounded-2xl shadow-2xl px-4 py-4"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={exportFormat === "pdf" ? PdfIconImg : ExcelIconImg}
                    alt=""
                    className="w-9 h-9 object-contain shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{exportFileName}</p>
                    <p className="text-xs text-slate-400 font-medium mt-0.5 flex items-center gap-1">
                      {exportProgress < 100 ? (
                        <>
                          <FiDownload className="animate-bounce text-[11px]" />
                          Exporting...
                        </>
                      ) : (
                        "Export complete"
                      )}
                    </p>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-[#C80017] to-[#6B0101] rounded-full"
                        animate={{ width: `${exportProgress}%` }}
                        transition={{ ease: "easeOut" }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => setIsExportToastOpen(false)}
                    className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer shrink-0"
                  >
                    <FiX className="text-base" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </ToastContainer>

      </motion.div>
    );
  }