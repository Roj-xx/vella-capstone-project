const { db, FieldValue } = require("../config/firebase");

const {
    DONOR_STATUS,
    DRIVE_STATUS,
    ATTENDANCE_STATUS,
    DONATION_STATUS,
} = require("../constants/enums");

const { recomputeDonorLastDonationDate } = require("../helpers/donorHelpers");
const { refreshDonorRewardsSafe } = require("./rewardsService");
const {
    isWithinDonationInterval,
    bloodTypeMatches,
} = require("../helpers/eligibility");
const {
    effectiveStatusOf,
    assertAttendanceAllowed,
} = require("./eventStatusSync");

// Self-heals the stored registeredCount on a blood request by recounting the
// actual non-cancelled participant documents, so it never drifts from truth.
const recomputeRequestRegisteredCount = async (requestId) => {
    const snapshot = await db
        .collection("requestParticipants")
        .where("requestId", "==", requestId)
        .get();

    const active = snapshot.docs.filter(
        (d) =>
            d.data().attendanceStatus !==
            ATTENDANCE_STATUS.CANCELLED
    ).length;

    await db
        .collection("bloodRequests")
        .doc(requestId)
        .update({
            registeredCount: active,
        });
};

// selfJoin: donor responding from the app (eligibility rules apply). Staff
// walk-in registration passes false and keeps the previous behavior.
const createRequestParticipant = async (
    requestId,
    donorUid,
    { selfJoin = false } = {}
) => {
    const participantId = `${requestId}_${donorUid}`;

    const participantRef = db
        .collection("requestParticipants")
        .doc(participantId);

    const requestRef = db
        .collection("bloodRequests")
        .doc(requestId);

    const userRef = db
        .collection("users")
        .doc(donorUid);

    const donorRef = db
        .collection("donors")
        .doc(donorUid);

    await db.runTransaction(async (transaction) => {
        const [
            requestDoc,
            userDoc,
            donorDoc,
            participantDoc,
        ] = await Promise.all([
            transaction.get(requestRef),
            transaction.get(userRef),
            transaction.get(donorRef),
            transaction.get(participantRef),
        ]);

        if (!requestDoc.exists) {
            throw new Error(
                "Blood request not found."
            );
        }

        if (!userDoc.exists) {
            throw new Error(
                "User profile not found."
            );
        }

        if (!donorDoc.exists) {
            throw new Error(
                "Donor profile not found."
            );
        }

        const request =
            requestDoc.data();

        const user = userDoc.data();

        const donor = donorDoc.data();
        const requestStatus = effectiveStatusOf(request, "requestDate");

        // Walk-in registration is attendance-time only.
        if (!selfJoin) assertAttendanceAllowed(requestStatus);

        if (
            selfJoin &&
            ![
                DRIVE_STATUS.UPCOMING,
                DRIVE_STATUS.ONGOING,
                DRIVE_STATUS.RESCHEDULED,
            ].includes(requestStatus)
        ) {
            throw new Error(
                "This blood request is no longer accepting participants."
            );
        }

        if (
            user.donorStatus !==
            DONOR_STATUS.VERIFIED
        ) {
            throw new Error(
                "Only verified donors may join a blood request."
            );
        }

        // Security (F7): enforce the same rules the app shows, so a modified
        // client or direct API call can't skip them (SRS Module 8).
        if (selfJoin && !bloodTypeMatches(donor.bloodType, request.bloodTypeNeeded)) {
            throw new Error(
                "Your blood type does not match this blood request."
            );
        }

        if (selfJoin && isWithinDonationInterval(donor.lastDonationDate)) {
            throw new Error(
                "You are not yet eligible to donate. Please wait until your next eligible donation date."
            );
        }

        if (participantDoc.exists) {
            const participant =
                participantDoc.data();

            switch (
                participant.attendanceStatus
            ) {
                case ATTENDANCE_STATUS.JOINED:
                    throw new Error(
                        "You have already joined this blood request."
                    );

                case ATTENDANCE_STATUS.CANCELLED:
                    transaction.update(
                        participantRef,
                        {
                            attendanceStatus:
                                ATTENDANCE_STATUS.JOINED,
                        }
                    );

                    transaction.update(
                        requestRef,
                        {
                            registeredCount:
                                FieldValue.increment(
                                    1
                                ),
                        }
                    );

                    return;

                default:
                    throw new Error(
                        "This participant can no longer join the blood request."
                    );
            }
        }

        transaction.set(participantRef, {
            requestId,

            donorUid,

            donorId: donor.donorId,

            joinedAt:
                FieldValue.serverTimestamp(),

            attendanceStatus:
                ATTENDANCE_STATUS.JOINED,

            donationStatus:
                DONATION_STATUS.PENDING,

            remarks: null,
        });

        transaction.update(requestRef, {
            registeredCount:
                FieldValue.increment(1),
        });
    });

    const participantDoc =
        await participantRef.get();

    await recomputeRequestRegisteredCount(requestId);

    return {
        participantId,
        ...participantDoc.data(),
    };
};

const joinBloodRequest = async (
    requestId,
    donorUid
) => {
    return createRequestParticipant(
        requestId,
        donorUid,
        { selfJoin: true }
    );
};

const addParticipantByAdmin = async (
    requestId,
    donorUid
) => {
    return createRequestParticipant(
        requestId,
        donorUid
    );
};

const cancelRequestParticipation = async (
    requestId,
    donorUid
) => {
    const participantId = `${requestId}_${donorUid}`;

    const participantRef = db
        .collection("requestParticipants")
        .doc(participantId);

    const requestRef = db
        .collection("bloodRequests")
        .doc(requestId);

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

        transaction.update(participantRef, {
            attendanceStatus:
                ATTENDANCE_STATUS.CANCELLED,
        });

        transaction.update(requestRef, {
            registeredCount:
                FieldValue.increment(-1),
        });
    });

    const participantDoc =
        await participantRef.get();

    await recomputeRequestRegisteredCount(requestId);

    return {
        participantId,
        ...participantDoc.data(),
    };
};

const getRequestParticipants = async (
    requestId
) => {
    const snapshot = await db
        .collection("requestParticipants")
        .where("requestId", "==", requestId)
        .get();

    return snapshot.docs.map((doc) => ({
        participantId: doc.id,
        ...doc.data(),
    }));
};

const updateAttendance = async (
    requestId,
    donorUid,
    attendanceStatus
) => {
    const participantId = `${requestId}_${donorUid}`;

    const participantRef = db
        .collection("requestParticipants")
        .doc(participantId);

    const requestRef = db
        .collection("bloodRequests")
        .doc(requestId);

    const donationRecordRef = db
        .collection("donationRecords")
        .doc(participantId);

    await db.runTransaction(async (transaction) => {
        const [
            participantDoc,
            requestDoc,
            donationRecordDoc,
        ] = await Promise.all([
            transaction.get(participantRef),
            transaction.get(requestRef),
            transaction.get(donationRecordRef),
        ]);

        if (!participantDoc.exists) {
            throw new Error("Participant not found.");
        }

        if (!requestDoc.exists) {
            throw new Error("Blood request not found.");
        }

        assertAttendanceAllowed(
            effectiveStatusOf(requestDoc.data(), "requestDate")
        );

        const participant = participantDoc.data();

        if (
            participant.attendanceStatus !==
                ATTENDANCE_STATUS.PRESENT &&
            attendanceStatus ===
                ATTENDANCE_STATUS.PRESENT
        ) {
            transaction.update(requestRef, {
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
            transaction.update(requestRef, {
                attendanceCount:
                    FieldValue.increment(-1),
            });
        }

        transaction.update(participantRef, {
            attendanceStatus,
        });

        if (
            attendanceStatus !==
                ATTENDANCE_STATUS.PRESENT &&
            donationRecordDoc.exists
        ) {
            transaction.delete(donationRecordRef);

            if (
                participant.donationStatus ===
                DONATION_STATUS.DONATED
            ) {
                transaction.update(requestRef, {
                    successfulDonationCount:
                        FieldValue.increment(-1),
                });
            }

            transaction.update(participantRef, {
                attendanceStatus,
                donationStatus:
                    DONATION_STATUS.PENDING,
            });
        }
    });

    await refreshDonorRewardsSafe(donorUid);

    const updated =
        await participantRef.get();

    return {
        participantId,
        ...updated.data(),
    };
};

const updateDonationStatus = async (
    adminUid,
    requestId,
    donorUid,
    donationStatus
) => {
    const participantId = `${requestId}_${donorUid}`;

    const participantRef = db
        .collection("requestParticipants")
        .doc(participantId);

    const requestRef = db
        .collection("bloodRequests")
        .doc(requestId);

    const donationRecordRef = db
        .collection("donationRecords")
        .doc(participantId);

    await db.runTransaction(async (transaction) => {
        const [
            participantDoc,
            requestDoc,
        ] = await Promise.all([
            transaction.get(participantRef),
            transaction.get(requestRef),
        ]);

        if (!participantDoc.exists) {
            throw new Error(
                "Participant not found."
            );
        }

        if (!requestDoc.exists) {
            throw new Error(
                "Blood request not found."
            );
        }

        const participant =
            participantDoc.data();

        const request =
            requestDoc.data();

        if (
            participant.attendanceStatus !==
            ATTENDANCE_STATUS.PRESENT
        ) {
            throw new Error(
                "Only present participants may receive a donation status."
            );
        }

        const currentStatus =
            participant.donationStatus;

        if (
            currentStatus === donationStatus
        ) {
            throw new Error(
                "Donation status is already set to this value."
            );
        }

        transaction.update(participantRef, {
            donationStatus,
        });

        // Pending/Not Donated -> Donated
        if (
            donationStatus ===
            DONATION_STATUS.DONATED
        ) {
            transaction.set(donationRecordRef, {
                donorUid:
                    participant.donorUid,

                donorId:
                    participant.donorId,

                donationType:
                    "request",

                referenceId:
                    requestId,

                donationDate:
                    request.requestDate,

                bloodStatus:
                    null,

                verifiedBy:
                    null,

                createdAt:
                    FieldValue.serverTimestamp(),
            });

            transaction.update(requestRef, {
                successfulDonationCount:
                    FieldValue.increment(1),
            });
        }

        // Donated -> Not Donated
        if (
            currentStatus ===
                DONATION_STATUS.DONATED &&
            donationStatus ===
                DONATION_STATUS.NOT_DONATED
        ) {
            transaction.delete(
                donationRecordRef
            );

            transaction.update(requestRef, {
                successfulDonationCount:
                    FieldValue.increment(-1),
            });
        }
    });

    await recomputeDonorLastDonationDate(donorUid);
    await refreshDonorRewardsSafe(donorUid);

    const updated =
        await participantRef.get();

    return {
        participantId,
        ...updated.data(),
    };
};

const updateBloodStatus = async (
    adminUid,
    requestId,
    donorUid,
    bloodStatus
) => {
    const participantId = `${requestId}_${donorUid}`;

    const participantRef = db
        .collection("requestParticipants")
        .doc(participantId);

    const donationRecordRef = db
        .collection("donationRecords")
        .doc(participantId);

    const participantDoc = await participantRef.get();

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

    const donationDoc = await donationRecordRef.get();

    if (!donationDoc.exists) {
        throw new Error("Donation record not found.");
    }

    await donationRecordRef.update({
        bloodStatus,
        verifiedBy: adminUid,
        verifiedAt: FieldValue.serverTimestamp(),
    });

    await refreshDonorRewardsSafe(donorUid);

    return {
        participantId,
        ...(
            await donationRecordRef.get()
        ).data(),
    };
};

const getDonationRecordsByRequest = async (requestId) => {
    const snapshot = await db
        .collection("donationRecords")
        .where("referenceId", "==", requestId)
        .where("donationType", "==", "request")
        .get();

    return snapshot.docs.map((doc) => ({
        participantId: doc.id,
        ...doc.data(),
    }));
};

module.exports = {
    joinBloodRequest,
    cancelRequestParticipation,
    getRequestParticipants,
    addParticipantByAdmin,
    updateAttendance,
    updateDonationStatus,
    updateBloodStatus,
    getDonationRecordsByRequest,
};