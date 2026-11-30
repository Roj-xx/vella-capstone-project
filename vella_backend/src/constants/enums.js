// User Roles
const USER_ROLE = {
    // Mobile app donor accounts.
    USER: "mobile_user",
    // New super-admin accounts (manage system users).
    SYSTEM_ADMIN: "system_admin",
    // Web portal (dashboard) accounts formerly known as "admin".
    SYSTEM_USER: "system_user",
};

// Registration Type
const REGISTRATION_TYPES = {
    APP: "app",
    MANUAL: "manual",
    // Added in bulk from a spreadsheet by staff; claimable like a manual record.
    IMPORTED: "imported",
    LINKED: "linked",
};

// Account Status
const ACCOUNT_STATUS = {
    ACTIVE: "active",
    INACTIVE: "inactive",
    SUSPENDED: "suspended",
};

// Donor Application Status
const DONOR_STATUS = {
    INCOMPLETE: "incomplete",
    PENDING: "pending",
    VERIFIED: "verified",
    REJECTED: "rejected",
    SUSPENDED: "suspended",
};

// Blood Types
const BLOOD_TYPES = {
    A_POSITIVE: "A+",
    A_NEGATIVE: "A-",
    B_POSITIVE: "B+",
    B_NEGATIVE: "B-",
    AB_POSITIVE: "AB+",
    AB_NEGATIVE: "AB-",
    O_POSITIVE: "O+",
    O_NEGATIVE: "O-",
    NOT_AVAILABLE: "not_available",
};

// Donor Types
const DONOR_TYPES = {
    FIRST_TIME: "first_time",
    OCCASIONAL: "occasional",
    REGULAR: "regular",
};

// Donation Drive Status
const DRIVE_STATUS = {
    UPCOMING: "upcoming",
    ONGOING: "ongoing",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
    RESCHEDULED: "rescheduled",
    FULL: "full",
    PROCESSING: "processing",
};

// Attendance Status
const ATTENDANCE_STATUS = {
    JOINED: "joined",
    PRESENT: "present",
    ABSENT: "absent",
    CANCELLED: "cancelled",
};

// Donation Status
const DONATION_STATUS = {
    PENDING: "pending",
    DONATED: "donated",
    NOT_DONATED: "not_donated",
};

// Blood Status
const BLOOD_STATUS = {
    VERIFIED: "verified",
    DEFERRED: "deferred",
};

// Urgency Level
const URGENCY_LEVEL = {
    NORMAL: "normal",
    HIGH: "high",
};

module.exports = {
    USER_ROLE,
    REGISTRATION_TYPES,
    ACCOUNT_STATUS,
    DONOR_STATUS,
    BLOOD_TYPES,
    DONOR_TYPES,
    DRIVE_STATUS,
    ATTENDANCE_STATUS,
    DONATION_STATUS,
    BLOOD_STATUS,
    URGENCY_LEVEL,
};