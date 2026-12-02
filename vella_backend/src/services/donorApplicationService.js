const { db, FieldValue } = require("../config/firebase");

const {
    USER_ROLE,
    ACCOUNT_STATUS,
    DONOR_STATUS,
    REGISTRATION_TYPES,
} = require("../constants/enums");

const {
    generateDonorId,
    applyBirthdateVerification,
    generateManualUserId,
    calculateNextEligibleDate,
} = require("../helpers/donorHelpers");

const {
    buildFullName,
    decorateProfile,
    normalizeNameParts,
} = require("../helpers/nameHelpers");

const {
    batchFetchDocs,
    batchWhereIn,
} = require("../helpers/firestoreBatch");

const {
    notifyApplicationApproved,
    notifyApplicationRejected,
} = require("./notificationService");

const createManualDonor = async (adminUid, data) => {
    data = normalizeNameParts(data);

    const created = await db.runTransaction(async (transaction) => {
        const usersRef = db.collection("users");
        const donorsRef = db.collection("donors");

        // Duplicate check
        // Search by mobileNumber + dateOfBirth first (selective filters),
        // then confirm the name matches by comparing the derived fullName
        // against the incoming data. This avoids querying on the stored
        // profile.fullName field.
        const duplicateQuery = await transaction.get(
            usersRef
                .where("profile.mobileNumber", "==", data.mobileNumber)
                .where("profile.dateOfBirth", "==", data.dateOfBirth)
        );

        // Verify name match from the returned profiles
        const nameMatches = duplicateQuery.docs.some((doc) => {
            const profile = doc.data().profile || {};
            return (
                buildFullName({
                    firstName: profile.firstName,
                    lastName: profile.lastName,
                    middleName: profile.middleName,
                    nameSuffix: profile.nameSuffix,
                }) ===
                buildFullName({
                    firstName: data.firstName,
                    lastName: data.lastName,
                    middleName: data.middleName,
                    nameSuffix: data.nameSuffix,
                })
            );
        });

if (duplicateQuery.docs.length > 0 && nameMatches) {
        throw new Error("Donor already exists.");
    }

        const donorCounterRef = db
            .collection("system")
            .doc("donorCounter");

        const manualCounterRef = db
            .collection("system")
            .doc("manualUserCounter");

        const donorCounterDoc = await transaction.get(donorCounterRef);
        const manualCounterDoc = await transaction.get(manualCounterRef);

        if (!donorCounterDoc.exists) {
            throw new Error("Donor counter not initialized.");
        }

        if (!manualCounterDoc.exists) {
            throw new Error("Manual user counter not initialized.");
        }

        const nextDonorCounter =
            donorCounterDoc.data().donorCounter + 1;

        const nextManualCounter =
            manualCounterDoc.data().manualUserCounter + 1;

        const year = new Date().getFullYear();

        const manualUid = generateManualUserId(
            year,
            nextManualCounter
        );

        const donorId = generateDonorId(
            year,
            nextDonorCounter
        );

        const userRef = usersRef.doc(manualUid);
        const donorRef = donorsRef.doc(manualUid);

        transaction.update(donorCounterRef, {
            donorCounter: nextDonorCounter,
        });

        transaction.update(manualCounterRef, {
            manualUserCounter: nextManualCounter,
        });

        transaction.set(userRef, {
            email: null,

            role: USER_ROLE.USER,

            registrationType:
                REGISTRATION_TYPES.MANUAL,

            accountStatus:
                ACCOUNT_STATUS.ACTIVE,

            donorStatus:
                DONOR_STATUS.VERIFIED,

            createdAt:
                FieldValue.serverTimestamp(),

            lastLogin: null,

            profile: {
                firstName: data.firstName,
                lastName: data.lastName,
                middleName: data.middleName || "",
                nameSuffix: data.nameSuffix || "",
                dateOfBirth: data.dateOfBirth,
                gender: data.gender,
                mobileNumber: data.mobileNumber,
                region: data.region,
                province: data.province,
                municipality: data.municipality,
                barangay: data.barangay,
                profileImage: "",
                points: 0,
            },
        });

        transaction.set(donorRef, {
            donorId,

            bloodType: data.bloodType,

            donorType: data.donorType,

            lastDonationDate:
                data.lastDonationDate || null,

            nextEligibleDonationDate:
                calculateNextEligibleDate(
                    data.lastDonationDate
                ),

            adminRemarks:
                data.adminRemarks || "",

            verifiedBy: adminUid,

            verifiedAt:
                FieldValue.serverTimestamp(),

            submittedAt: null,
        });

        return {
            uid: manualUid,
        };
    });

    const donorDoc = await db
        .collection("donors")
        .doc(created.uid)
        .get();

    return {
        uid: created.uid,
        ...donorDoc.data(),
    };
};

const getDonorDonationStats = async (donorUid) => {
    const snapshot = await db
        .collection("donationRecords")
        .where("donorUid", "==", donorUid)
        .get();

    let total = 0;
    let drives = 0;
    let requests = 0;

    snapshot.docs.forEach((doc) => {
        const record = doc.data();

        total += 1;

        if (record.donationType === "drive") {
            drives += 1;
        } else if (record.donationType === "request") {
            requests += 1;
        }
    });

    return { total, drives, requests };
};

const getDonorApplications = async (status) => {
    let query = db.collection("users");

    if (status) {
        query = query.where("donorStatus", "==", status);
    }

    const snapshot = await query.get();

    // Only public donor accounts are listed in the portal; system accounts
    // (system_user / system_admin) stay behind the scenes and are managed
    // exclusively by the system-admin pages.
    const userDocs = snapshot.docs.filter((doc) => {
        const userRole = doc.data().role;
        return (
            userRole !== USER_ROLE.SYSTEM_ADMIN &&
            userRole !== USER_ROLE.SYSTEM_USER
        );
    });
    const uids = userDocs.map((doc) => doc.id);

    let donorMap = {};
    let statsMap = {};

    if (uids.length > 0) {
        donorMap = await batchFetchDocs("donors", uids);

        if (status === DONOR_STATUS.VERIFIED) {
            statsMap = {};
            uids.forEach((uid) => {
                statsMap[uid] = { total: 0, drives: 0, requests: 0 };
            });

            const recordDocs = await batchWhereIn(
                "donationRecords",
                "donorUid",
                uids
            );

            recordDocs.forEach((doc) => {
                const record = doc.data();
                const entry = statsMap[record.donorUid];
                if (!entry) return;

                entry.total += 1;

                if (record.donationType === "drive") {
                    entry.drives += 1;
                } else if (record.donationType === "request") {
                    entry.requests += 1;
                }
            });
        }
    }

    const applications = userDocs.map((userDoc) => {
        const user = userDoc.data();
        const uid = userDoc.id;

        return {
            uid,
            email: user.email,
            role: user.role,
            registrationType: user.registrationType,
            accountStatus: user.accountStatus,
            donorStatus: user.donorStatus,
            createdAt: user.createdAt,
            profile: decorateProfile(user.profile),
            donor: donorMap[uid] || null,
            donationStats:
                statsMap[uid] || { total: 0, drives: 0, requests: 0 },
        };
    });

    return applications;
};

const getDonorApplication = async (uid) => {
    const [userDoc, donorDoc] = await Promise.all([
        db.collection("users").doc(uid).get(),
        db.collection("donors").doc(uid).get(),
    ]);

    if (!userDoc.exists || userDoc.data().role !== USER_ROLE.USER) {
        throw new Error("User profile not found.");
    }

    let verifiedByName = null;

    if (donorDoc.exists) {
        const donorData = donorDoc.data();

        if (donorData.verifiedBy) {
            const verifiedByDoc = await db
                .collection("users")
                .doc(donorData.verifiedBy)
                .get();

            if (verifiedByDoc.exists) {
                const verifiedByUser = verifiedByDoc.data();

                verifiedByName =
                    verifiedByUser.profile?.fullName ||
                    buildFullName(verifiedByUser.profile) ||
                    verifiedByUser.email ||
                    null;
            }
        }
    }

    return {
        uid,
        email: userDoc.data().email,
        role: userDoc.data().role,
        registrationType: userDoc.data().registrationType,
        accountStatus: userDoc.data().accountStatus,
        donorStatus: userDoc.data().donorStatus,
        createdAt: userDoc.data().createdAt,
        profile: decorateProfile(userDoc.data().profile),
        donor: donorDoc.exists ? donorDoc.data() : null,
        verifiedByName,
    };
};

const updateDonorApplication = async (uid, data) => {
    const userRef = db.collection("users").doc(uid);
    const donorRef = db.collection("donors").doc(uid);

    const userDoc = await userRef.get();
    const donorDoc = await donorRef.get();

    if (!userDoc.exists || userDoc.data().role !== USER_ROLE.USER) {
        throw new Error("User profile not found.");
    }

    const currentUser = userDoc.data();

    // Interrupted/app registrations may reach this without a donors document
    // yet. Saving a profile for them must create it instead of failing.
    const currentDonor = donorDoc.exists
        ? donorDoc.data()
        : null;

    // -----------------------------
    // PERSONAL INFORMATION
    // -----------------------------
    let updatedProfile = {
        ...(currentUser.profile || {}),
    };

    const profileFields = [
        "firstName",
        "lastName",
        "middleName",
        "nameSuffix",
        "dateOfBirth",
        "gender",
        "mobileNumber",
        "region",
        "province",
        "municipality",
        "barangay",
    ];

    profileFields.forEach((field) => {
        if (data[field] !== undefined) {
            updatedProfile[field] = data[field];
        }
    });

    applyBirthdateVerification(currentUser.profile, updatedProfile, data);

    updatedProfile = normalizeNameParts(updatedProfile);

    updatedProfile.fullName = buildFullName(updatedProfile);

    // -----------------------------
    // DONOR INFORMATION
    // -----------------------------
    const updatedDonor = {
        ...(currentDonor || {}),
    };

    if (data.bloodType !== undefined) {
        updatedDonor.bloodType = data.bloodType;
    }

    if (data.donorType !== undefined) {
        updatedDonor.donorType = data.donorType;
    }

    if (data.lastDonationDate !== undefined) {
        const candidate =
            data.lastDonationDate || null;

        // Guard against display placeholders (e.g. "No Previous Donation")
        // or other unparseable values reaching the date math below.
        const parsed =
            typeof candidate === "string"
                ? new Date(candidate)
                : null;

        const isValid =
            parsed !== null &&
            !Number.isNaN(parsed.getTime());

        updatedDonor.lastDonationDate = isValid
            ? candidate
            : null;

        updatedDonor.nextEligibleDonationDate = isValid
            ? calculateNextEligibleDate(candidate)
            : null;
    }

    if (data.adminRemarks !== undefined) {
        updatedDonor.adminRemarks = data.adminRemarks;
    }

    // -----------------------------
    // SAVE BOTH DOCUMENTS
    // -----------------------------
    await db.runTransaction(async (transaction) => {
        transaction.update(userRef, {
            profile: updatedProfile,
        });

        if (donorDoc.exists) {
            transaction.update(donorRef, updatedDonor);
        } else {
            transaction.set(donorRef, updatedDonor);
        }
    });

    // -----------------------------
    // RETURN UPDATED DATA
    // -----------------------------
    const [updatedUserDoc, updatedDonorDoc] =
        await Promise.all([
            userRef.get(),
            donorRef.get(),
        ]);

    return {
        uid,
        email: updatedUserDoc.data().email,
        role: updatedUserDoc.data().role,
        registrationType:
            updatedUserDoc.data().registrationType,
        accountStatus:
            updatedUserDoc.data().accountStatus,
        donorStatus:
            updatedUserDoc.data().donorStatus,
        profile: updatedUserDoc.data().profile,
        donor: updatedDonorDoc.data(),
    };
};

const verifyDonorApplication = async (adminUid, uid, donorData) => {
    await db.runTransaction(async (transaction) => {
        const userRef = db.collection("users").doc(uid);
        const donorRef = db.collection("donors").doc(uid);
        const counterRef = db.collection("system").doc("donorCounter");

        const userDoc = await transaction.get(userRef);

        if (!userDoc.exists || userDoc.data().role !== USER_ROLE.USER) {
            throw new Error("User profile not found.");
        }

        const user = userDoc.data();

        if (
            user.donorStatus !== DONOR_STATUS.PENDING &&
            user.donorStatus !== DONOR_STATUS.REJECTED &&
            user.donorStatus !== DONOR_STATUS.INCOMPLETE
        ) {
            throw new Error(
                "Only incomplete, pending, or rejected donor applications can be verified."
            );
        }

        const donorDoc = await transaction.get(donorRef);

        // Some interrupted/app registrations become "incomplete" without a
        // donors document yet. Approving them must create that document
        // instead of failing the verification.
        const currentDonor = donorDoc.exists
            ? donorDoc.data()
            : null;

        const counterDoc = await transaction.get(counterRef);

        if (!counterDoc.exists) {
            throw new Error("Donor counter not initialized.");
        }

        const nextCounter =
            counterDoc.data().donorCounter + 1;

        const donorId = generateDonorId(
            new Date().getFullYear(),
            nextCounter
        );

        const candidateLastDonation =
            donorData.lastDonationDate ??
            currentDonor?.lastDonationDate ??
            null;

        const parsedLastDonation =
            typeof candidateLastDonation === "string"
                ? new Date(candidateLastDonation)
                : null;

        const lastDonationDate =
            parsedLastDonation !== null &&
            !Number.isNaN(parsedLastDonation.getTime())
                ? candidateLastDonation
                : null;

        const nextEligibleDonationDate =
            calculateNextEligibleDate(lastDonationDate);

        transaction.update(counterRef, {
            donorCounter: nextCounter,
        });

        const donorFields = {
            donorId,
            bloodType:
                donorData.bloodType ??
                currentDonor?.bloodType,
            donorType:
                donorData.donorType ??
                currentDonor?.donorType,
            lastDonationDate,
            nextEligibleDonationDate,
            adminRemarks:
                donorData.adminRemarks ??
                currentDonor?.adminRemarks ??
                "",
            verifiedBy: adminUid,
            verifiedAt:
                FieldValue.serverTimestamp(),
        };

        // The add-on (features/autoDonorProfileOnJoin) plants a temporary
        // placeholder donors/<uid> doc when an unverified user joins a drive.
        // When that donor is finally verified here, discard the placeholder
        // and write the real, clean verified doc (keeps its submittedAt).
        const isAddonPlaceholder =
            donorDoc.exists &&
            donorDoc.data().addonAutoPlaceholder === true;

        if (isAddonPlaceholder) {
            transaction.set(donorRef, {
                ...donorFields,
                ...(currentDonor?.submittedAt
                    ? { submittedAt: currentDonor.submittedAt }
                    : {}),
            });
        } else if (donorDoc.exists) {
            transaction.update(donorRef, donorFields);
        } else {
            transaction.set(donorRef, donorFields);
        }

        transaction.update(userRef, {
            donorStatus: DONOR_STATUS.VERIFIED,
        });
    });

    const verifiedDonor = await db
        .collection("donors")
        .doc(uid)
        .get();

    // Add-on notifications: pinaalam sa mobile user na naaprubahan ang kanyang
    // donor application. Fire-and-forget.
    void notifyApplicationApproved(uid).catch(() => {});

    return {
        uid,
        ...verifiedDonor.data(),
    };
};

const rejectDonorApplication = async (
    adminUid,
    uid,
    remarks
) => {
    await db.runTransaction(async (transaction) => {
        const userRef = db.collection("users").doc(uid);
        const donorRef = db.collection("donors").doc(uid);

        const userDoc = await transaction.get(userRef);

        if (!userDoc.exists || userDoc.data().role !== USER_ROLE.USER) {
            throw new Error("User profile not found.");
        }

        const { donorStatus } = userDoc.data();

        if (
            donorStatus !== DONOR_STATUS.PENDING &&
            donorStatus !== DONOR_STATUS.INCOMPLETE
        ) {
            throw new Error(
                "Only pending or incomplete donor applications can be rejected."
            );
        }

        const donorDoc = await transaction.get(donorRef);

        if (!donorDoc.exists) {
            throw new Error("Donor profile not found.");
        }

        transaction.update(donorRef, {
            donorId: null,
            adminRemarks: remarks,
            verifiedBy: adminUid,
            verifiedAt: FieldValue.serverTimestamp(),
        });

        transaction.update(userRef, {
            donorStatus: DONOR_STATUS.REJECTED,
        });
    });

    const updatedDonor = await db
        .collection("donors")
        .doc(uid)
        .get();

    // Add-on notifications: pinaalam sa mobile user na tinanggihan ang kanyang
    // donor application. Fire-and-forget.
    void notifyApplicationRejected(uid).catch(() => {});

    return {
        uid,
        ...updatedDonor.data(),
    };
};

module.exports = {
    createManualDonor,
    getDonorApplications,
    getDonorApplication,
    updateDonorApplication,
    verifyDonorApplication,
    rejectDonorApplication,
};