const { db, FieldValue } = require("../config/firebase");
const { DONOR_STATUS } = require("../constants/enums");
const {
    notifyApplicationPending,
} = require("./notificationService");

const submitDonorProfile = async (uid, donorData) => {
    const userRef = db.collection("users").doc(uid);
    const donorRef = db.collection("donors").doc(uid);

    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("User profile not found.");
    }

    const user = userDoc.data();

    const donorDoc = await donorRef.get();

    if (!donorDoc.exists) {
        await donorRef.set({
            donorId: null,
            bloodType: donorData.bloodType,
            donorType: donorData.donorType,
            lastDonationDate: donorData.lastDonationDate || null,
            nextEligibleDonationDate: null,
            adminRemarks: "",
            verifiedBy: null,
            submittedAt: FieldValue.serverTimestamp(),
            verifiedAt: null,
        });

        await userRef.update({
            donorStatus: DONOR_STATUS.PENDING,
        });

        // Add-on notifications: pinaalam sa mga system user na may bagong
        // PENDING donor application. Fire-and-forget.
        void notifyApplicationPending(uid).catch(() => {});

        const createdDonor = await donorRef.get();

        return {
            uid: createdDonor.id,
            ...createdDonor.data(),
        };
    }

    if (user.donorStatus === DONOR_STATUS.REJECTED) {
        await donorRef.update({
            donorId: null,
            bloodType: donorData.bloodType,
            donorType: donorData.donorType,
            lastDonationDate: donorData.lastDonationDate || null,
            nextEligibleDonationDate: null,
            adminRemarks: "",
            verifiedBy: null,
            verifiedAt: null,
            submittedAt: FieldValue.serverTimestamp(),
        });

        await userRef.update({
            donorStatus: DONOR_STATUS.PENDING,
        });

        // Add-on notifications: pinaalam sa mga system user ang re-submitted
        // (dating rejected) donor application. Fire-and-forget.
        void notifyApplicationPending(uid).catch(() => {});

        const updatedDonor = await donorRef.get();

        return {
            uid: updatedDonor.id,
            ...updatedDonor.data(),
        };
    }

    throw new Error("Donor application already exists.");
};

const getDonorProfile = async (uid) => {
    const donorRef = db.collection("donors").doc(uid);

    const donorDoc = await donorRef.get();

    if (!donorDoc.exists) {
        throw new Error("Donor profile not found.");
    }

    return {
        uid: donorDoc.id,
        ...donorDoc.data(),
    };
};

const updateDonorProfile = async (uid, donorData) => {
    const userRef = db.collection("users").doc(uid);
    const donorRef = db.collection("donors").doc(uid);

    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("User profile not found.");
    }

    const user = userDoc.data();

    if (
        user.donorStatus === DONOR_STATUS.VERIFIED ||
        user.donorStatus === DONOR_STATUS.SUSPENDED
    ) {
        throw new Error("Donor profile can no longer be edited.");
    }

    const donorDoc = await donorRef.get();

    if (!donorDoc.exists) {
        throw new Error("Donor profile not found.");
    }

    const currentDonor = donorDoc.data();

    const updatedDonor = {
        ...currentDonor,
    };

    const allowedFields = [
        "bloodType",
        "donorType",
        "lastDonationDate",
    ];

    allowedFields.forEach((field) => {
        if (donorData[field] !== undefined) {
            updatedDonor[field] = donorData[field];
        }
    });

    // Completing/submitting a previously INCOMPLETE or REJECTED donor
    // profile moves the application to PENDING for admin review. A PENDING
    // application stays PENDING (still under review).
    if (
        user.donorStatus === DONOR_STATUS.REJECTED ||
        user.donorStatus === DONOR_STATUS.INCOMPLETE
    ) {
        updatedDonor.adminRemarks = "";
        updatedDonor.verifiedBy = null;
        updatedDonor.verifiedAt = null;
        updatedDonor.submittedAt = FieldValue.serverTimestamp();

        await userRef.update({
            donorStatus: DONOR_STATUS.PENDING,
        });

        // Add-on notifications: pinaalam sa mga system user ang bagong
        // (o re-submitted) PENDING donor application. Fire-and-forget.
        void notifyApplicationPending(uid).catch(() => {});
    }

    await donorRef.update(updatedDonor);

    const updatedDoc = await donorRef.get();

    return {
        uid: updatedDoc.id,
        ...updatedDoc.data(),
    };
};

module.exports = {
    submitDonorProfile,
    getDonorProfile,
    updateDonorProfile,
};