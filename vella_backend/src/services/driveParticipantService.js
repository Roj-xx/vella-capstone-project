const { db, FieldValue } = require("../config/firebase");

const {
    DONOR_STATUS,
    DRIVE_STATUS,
    ATTENDANCE_STATUS,
    DONATION_STATUS,
    BLOOD_STATUS,
} = require("../constants/enums");

const { recomputeDonorLastDonationDate } = require("../helpers/donorHelpers");
const { refreshDonorRewardsSafe } = require("./rewardsService");
const { isWithinDonationInterval } = require("../helpers/eligibility");
const {
    effectiveStatusOf,
    assertAttendanceAllowed,
} = require("./eventStatusSync");

// Self-heals the stored registeredCount on a donation drive by recounting the
// actual non-cancelled participant documents, so it never drifts from truth.
const recomputeDriveRegisteredCount = async (driveId) => {
    const snapshot = await db
        .collection("driveParticipants")
        .where("driveId", "==", driveId)
        .get();

    const active = snapshot.docs.filter(
        (d) =>
            d.data().attendanceStatus !==
            ATTENDANCE_STATUS.CANCELLED
    ).length;

    await db
        .collection("donationDrives")
        .doc(driveId)
        .update({
            registeredCount: active,
        });
};

// selfJoin: donor joining from the app (eligibility rules apply). Staff
// walk-in registration passes false and keeps the previous behavior.
const createParticipant = async (driveId, donorUid, { selfJoin = false } = {}) => {
    const participantId = `${driveId}_${donorUid}`;

    const participantRef = db
        .collection("driveParticipants")
        .doc(participantId);

    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    const userRef = db
        .collection("users")
        .doc(donorUid);

    const donorRef = db
        .collection("donors")
        .doc(donorUid);

    await db.runTransaction(async (transaction) => {
        const [
            driveDoc,
            userDoc,
            donorDoc,
            participantDoc,
        ] = await Promise.all([
            transaction.get(driveRef),
            transaction.get(userRef),
            transaction.get(donorRef),
            transaction.get(participantRef),
        ]);

        if (!driveDoc.exists) {
            throw new Error("Donation drive not found.");
        }

        if (!userDoc.exists) {
            throw new Error("User profile not found.");
        }

        if (!donorDoc.exists) {
            throw new Error("Donor profile not found.");
        }

        const drive = driveDoc.data();
        const user = userDoc.data();
        const donor = donorDoc.data();
        const driveStatus = effectiveStatusOf(drive, "driveDate");

        // Walk-in registration is attendance-time only.
        if (!selfJoin) assertAttendanceAllowed(driveStatus);

        if (
            selfJoin &&
            ![
                DRIVE_STATUS.UPCOMING,
                DRIVE_STATUS.ONGOING,
                DRIVE_STATUS.RESCHEDULED,
            ].includes(driveStatus)
        ) {
            throw new Error(
                "This donation drive is no longer accepting participants."
            );
        }

        if (
            user.donorStatus !== DONOR_STATUS.VERIFIED &&
            user.donorStatus !== DONOR_STATUS.INCOMPLETE &&
            user.donorStatus !== DONOR_STATUS.REJECTED &&
            user.donorStatus !== DONOR_STATUS.PENDING
        ) {
            throw new Error(
                "Only verified donors may join a donation drive."
            );
        }

        // Security (F7): donation interval is enforced server-side too
        // (SRS Module 7).

        if (selfJoin && isWithinDonationInterval(donor.lastDonationDate)) {
            throw new Error(
                "You are not yet eligible to donate. Please wait until your next eligible donation date."
            );
        }

        if (participantDoc.exists) {
            const participant = participantDoc.data();

            switch (participant.attendanceStatus) {
                case ATTENDANCE_STATUS.JOINED:
                    throw new Error(
                        "You have already joined this donation drive."
                    );

                default:
                    throw new Error(
                        "This participant can no longer join the donation drive."
                    );
            }
        }

        transaction.set(participantRef, {
            driveId,

            donorUid,

            donorId: donor.donorId,

            joinedAt:
                FieldValue.serverTimestamp(),

            attendanceStatus:
                ATTENDANCE_STATUS.JOINED,

            donationStatus: DONATION_STATUS.PENDING,

            remarks: null,
        });

        transaction.update(driveRef, {
            registeredCount:
                FieldValue.increment(1),
        });
    });

    const participantDoc = await participantRef.get();

    await recomputeDriveRegisteredCount(driveId);

    return {
        participantId,
        ...participantDoc.data(),
    };
};

const joinDonationDrive = async (
    driveId,
    donorUid
) => {
    return createParticipant(
        driveId,
        donorUid,
        { selfJoin: true }
    );
};

const addParticipantByAdmin = async (
    driveId,
    donorUid
) => {
    return createParticipant(
        driveId,
        donorUid
    );
};

const cancelParticipation = async (
    driveId,
    donorUid
) => {
    const participantId = `${driveId}_${donorUid}`;

    const participantRef = db
        .collection("driveParticipants")
        .doc(participantId);

    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    await db.runTransaction(async (transaction) => {
        const participantDoc =
            await transaction.get(participantRef);

        if (!participantDoc.exists) {
            throw new Error(
                "Participant not found."
            );
        }

        const participant = participantDoc.data();

        if (
            participant.attendanceStatus ===
            ATTENDANCE_STATUS.PRESENT
        ) {
            throw new Error(
                "You can no longer cancel your participation."
            );
        }

        if (
            participant.attendanceStatus ===
            ATTENDANCE_STATUS.CANCELLED
        ) {
            throw new Error(
                "You have already cancelled your participation."
            );
        }

        transaction.delete(participantRef);

        transaction.update(driveRef, {
            registeredCount:
                FieldValue.increment(-1),
        });
    });

    await recomputeDriveRegisteredCount(driveId);

    return {
        participantId,
        cancelled: true,
    };
};

const getDriveParticipants = async (
    driveId
) => {
    const snapshot = await db
        .collection("driveParticipants")
        .where("driveId", "==", driveId)
        .get();

    return snapshot.docs
        .filter(
            (doc) =>
                doc.data().attendanceStatus !==
                ATTENDANCE_STATUS.CANCELLED
        )
        .map((doc) => ({
            participantId: doc.id,
            ...doc.data(),
        }));
};

const updateAttendance = async (
    driveId,
    donorUid,
    attendanceStatus
) => {
    const participantId = `${driveId}_${donorUid}`;

    const participantRef = db
        .collection("driveParticipants")
        .doc(participantId);

    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    await db.runTransaction(async (transaction) => {
        const [
            participantDoc,
            driveDoc,
        ] = await Promise.all([
            transaction.get(participantRef),
            transaction.get(driveRef),
        ]);

        if (!participantDoc.exists) {
            throw new Error("Participant not found.");
        }

        if (!driveDoc.exists) {
            throw new Error("Donation drive not found.");
        }

        assertAttendanceAllowed(
            effectiveStatusOf(driveDoc.data(), "driveDate")
        );

        const participant = participantDoc.data();

        const updates = {
            attendanceStatus,
        };

        if (
            participant.attendanceStatus !==
                ATTENDANCE_STATUS.PRESENT &&
            attendanceStatus ===
                ATTENDANCE_STATUS.PRESENT
        ) {
            transaction.update(driveRef, {
                attendanceCount:
                    FieldValue.increment(1),
            });
        }

        if (
            participant.attendanceStatus ===
                ATTENDANCE_STATUS.PRESENT &&
            attendanceStatus !==
                ATTENDANCE_STATUS.PRESENT
        ) {
            transaction.update(driveRef, {
                attendanceCount:
                    FieldValue.increment(-1),
            });
        }

        transaction.update(
            participantRef,
            updates
        );
    });

    const updated = await participantRef.get();

    return {
        participantId,
        ...updated.data(),
    };
};

const updateDonationStatus = async (
    adminUid,
    driveId,
    donorUid,
    donationStatus
) => {
    const participantId = `${driveId}_${donorUid}`;

    const participantRef = db
        .collection("driveParticipants")
        .doc(participantId);

    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    const donationRecordRef = db
        .collection("donationRecords")
        .doc(participantId);

    await db.runTransaction(async (transaction) => {
        const [
            participantDoc,
            driveDoc,
        ] = await Promise.all([
            transaction.get(participantRef),
            transaction.get(driveRef),
        ]);

        if (!participantDoc.exists) {
            throw new Error("Participant not found.");
        }

        if (!driveDoc.exists) {
            throw new Error("Donation drive not found.");
        }

        const participant = participantDoc.data();
        const drive = driveDoc.data();

        if (
            participant.attendanceStatus !==
            ATTENDANCE_STATUS.PRESENT
        ) {
            throw new Error(
                "Only present participants may receive a donation status."
            );
        }

        const currentStatus =
            participant.donationStatus || DONATION_STATUS.PENDING;

        if (currentStatus === donationStatus) {
            throw new Error(
                "Donation status is already set to this value."
            );
        }

        transaction.update(participantRef, {
            donationStatus,
        });

        if (
            donationStatus === DONATION_STATUS.DONATED &&
            currentStatus !== DONATION_STATUS.DONATED
        ) {
            transaction.set(donationRecordRef, {
                donorUid: participant.donorUid,
                donorId: participant.donorId,
                donationType: "drive",
                referenceId: driveId,
                donationDate: drive.driveDate,
                bloodStatus: null,
                verifiedBy: adminUid,
                createdAt: FieldValue.serverTimestamp(),
            });

            transaction.update(driveRef, {
                successfulDonationCount:
                    FieldValue.increment(1),
            });
        }

        if (
            currentStatus === DONATION_STATUS.DONATED &&
            donationStatus === DONATION_STATUS.NOT_DONATED
        ) {
            transaction.delete(donationRecordRef);

            transaction.update(driveRef, {
                successfulDonationCount:
                    FieldValue.increment(-1),
            });
        }
    });

    await recomputeDonorLastDonationDate(donorUid);
    await refreshDonorRewardsSafe(donorUid);

    const updated = await participantRef.get();

    return {
        participantId,
        ...updated.data(),
    };
};

const getDriveDonationRecords = async (driveId) => {
    const snapshot = await db
        .collection("donationRecords")
        .where("referenceId", "==", driveId)
        .where("donationType", "==", "drive")
        .get();

    return snapshot.docs.map((doc) => ({
        donationId: doc.id,
        ...doc.data(),
    }));
};

const updateParticipantBloodStatus = async (
    adminUid,
    driveId,
    donorUid,
    bloodStatus,
    remarks = null
) => {
    const participantId = `${driveId}_${donorUid}`;

    const participantRef = db
        .collection("driveParticipants")
        .doc(participantId);

    const donationRecordRef = db
        .collection("donationRecords")
        .doc(participantId);

    await db.runTransaction(async (transaction) => {
        const [
            participantDoc,
            donationRecordDoc,
        ] = await Promise.all([
            transaction.get(participantRef),
            transaction.get(donationRecordRef),
        ]);

        if (!participantDoc.exists) {
            throw new Error("Participant not found.");
        }

        const participant = participantDoc.data();

        if (
            participant.attendanceStatus !==
            ATTENDANCE_STATUS.PRESENT
        ) {
            throw new Error(
                "Only present participants may have their blood status updated."
            );
        }

        if (
            participant.donationStatus !==
            DONATION_STATUS.DONATED
        ) {
            throw new Error(
                "Blood must be marked as collected before verification."
            );
        }

        transaction.update(participantRef, {
            verificationOutcome: bloodStatus,
            remarks: remarks ?? participant.remarks ?? null,
        });

        if (donationRecordDoc.exists) {
            transaction.update(donationRecordRef, {
                bloodStatus,
                verifiedBy: adminUid,
                updatedAt: FieldValue.serverTimestamp(),
            });
        }
    });

    await refreshDonorRewardsSafe(donorUid);

    const updated = await participantRef.get();

    return {
        participantId,
        ...updated.data(),
    };
};

module.exports = {
    joinDonationDrive,
    cancelParticipation,
    getDriveParticipants,
    addParticipantByAdmin,
    updateAttendance,
    updateDonationStatus,
    updateParticipantBloodStatus,
    getDriveDonationRecords,
};