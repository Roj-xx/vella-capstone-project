/* ============================================================
 * ADD-ON FEATURE: auto-create a placeholder donor profile when
 * a non-verified user (no `donors/<uid>` doc yet) joins a
 * donation drive.
 *
 * This feature does NOT modify the core join logic
 * (driveParticipantService.createParticipant). It only catches
 * the "Donor profile not found." error and retries once after
 * fabricating a minimal draft donor profile.
 *
 * The placeholder doc is flagged with `addonAutoPlaceholder: true`
 * and is discarded (replaced by a clean, real donor doc) when the
 * system user verifies the donor application
 * (donorApplicationService.verifyDonorApplication).
 *
 * HOW TO REVERT:
 *   1. In driveParticipantController.js, restore the `joinDrive`
 *      handler to call `joinDonationDrive(...)` directly.
 *   2. In donorApplicationService.js, remove the
 *      `isAddonPlaceholder` branch.
 *   3. Delete this file and remove its `require` from the controller.
 ============================================================ */

const { db, FieldValue } = require("../config/firebase");
const { DONOR_STATUS } = require("../constants/enums");
const {
    joinDonationDrive,
} = require("../services/driveParticipantService");

// Creates a minimal draft `donors/<uid>` doc so the core join
// logic succeeds. No-op (returns false) if a donor doc already
// exists or if the user is verified/suspended. Does NOT change
// `user.donorStatus`.
const ensureDonorProfileForDriveJoin = async (uid) => {
    const userRef = db.collection("users").doc(uid);
    const donorRef = db.collection("donors").doc(uid);

    const [userDoc, donorDoc] = await Promise.all([
        userRef.get(),
        donorRef.get(),
    ]);

    if (!userDoc.exists) {
        return false;
    }

    if (donorDoc.exists) {
        return false;
    }

    const user = userDoc.data();

    if (
        user.donorStatus === DONOR_STATUS.VERIFIED ||
        user.donorStatus === DONOR_STATUS.SUSPENDED
    ) {
        return false;
    }

    await donorRef.set({
        donorId: null,
        bloodType: null,
        donorType: null,
        lastDonationDate: null,
        nextEligibleDonationDate: null,
        adminRemarks: "",
        verifiedBy: null,
        verifiedAt: null,
        submittedAt: FieldValue.serverTimestamp(),
        addonAutoPlaceholder: true,
    });

    return true;
};

// Wrapper around the real join service: on the very specific
// "Donor profile not found." failure, fabricates the missing
// profile (add-on) then retries the join once.
const joinDriveWithAutoDonorProfile = async (
    driveId,
    donorUid
) => {
    try {
        return await joinDonationDrive(driveId, donorUid);
    } catch (error) {
        if (error.message !== "Donor profile not found.") {
            throw error;
        }

        await ensureDonorProfileForDriveJoin(donorUid);

        return await joinDonationDrive(driveId, donorUid);
    }
};

module.exports = {
    ensureDonorProfileForDriveJoin,
    joinDriveWithAutoDonorProfile,
};