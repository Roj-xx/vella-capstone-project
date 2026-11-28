const { db, FieldValue } = require("../config/firebase");
const { announceNewEvent } = require("./eventBroadcastService");
const { sendSilentRefresh } = require("./notificationService");

const refresh = () => void sendSilentRefresh().catch(() => {});

const {
    DRIVE_STATUS,
} = require("../constants/enums");
const {
    syncEventStatus,
    assertCanPostpone,
    assertDateNotPast,
    assertWindowNotPast,
    assertCanRestart,
} = require("./eventStatusSync");

const createBloodRequest = async (
    adminUid,
    requestData
) => {
    const requestRef =
        db.collection("bloodRequests").doc();

    await requestRef.set({
        title: requestData.title,

        bloodTypeNeeded:
            requestData.bloodTypeNeeded,

        urgencyLevel:
            requestData.urgencyLevel,

        description:
            requestData.description ?? "",

        venue: requestData.venue,

        municipality:
            requestData.municipality,

        requestDate:
            requestData.requestDate,

        startTime:
            requestData.startTime,

        endTime:
            requestData.endTime,

        targetDonors:
            requestData.targetDonors,

        registeredCount: 0,

        attendanceCount: 0,

        successfulDonationCount: 0,

        status:
            DRIVE_STATUS.UPCOMING,

        createdBy: adminUid,

        createdAt:
            FieldValue.serverTimestamp(),

        updatedAt:
            FieldValue.serverTimestamp(),
    });

    const requestDoc =
        await requestRef.get();

    announceNewEvent("request", requestDoc.id, requestDoc.data()).catch(() => {});
    refresh();

    return {
        requestId: requestDoc.id,
        ...requestDoc.data(),
    };
};

const getBloodRequests = async (
    status
) => {
    let query =
        db.collection("bloodRequests");

    if (status) {
        query = query.where(
            "status",
            "==",
            status
        );
    }

    const snapshot = await query.get();

    return Promise.all(
        snapshot.docs.map(async (doc) => ({
            requestId: doc.id,
            ...(await syncEventStatus(doc.ref, doc.data(), "requestDate")),
        }))
    );
};

const getBloodRequest = async (
    requestId
) => {
    const doc = await db
        .collection("bloodRequests")
        .doc(requestId)
        .get();

    if (!doc.exists) {
        throw new Error(
            "Blood request not found."
        );
    }

    return {
        requestId: doc.id,
        ...(await syncEventStatus(doc.ref, doc.data(), "requestDate")),
    };
};

const updateBloodRequest = async (
    requestId,
    data
) => {
    const ref = db
        .collection("bloodRequests")
        .doc(requestId);

    const doc = await ref.get();

    if (!doc.exists) {
        throw new Error(
            "Blood request not found."
        );
    }

    if (
        data.requestDate !== undefined &&
        data.requestDate !== doc.data().requestDate
    ) {
        assertDateNotPast(data.requestDate);
    }

    await ref.update({
        ...data,
        updatedAt:
            FieldValue.serverTimestamp(),
    });

    const updated =
        await ref.get();
    refresh();

    return {
        requestId: updated.id,
        ...updated.data(),
    };
};

const updateRequestStatus = async (
    requestId,
    status
) => {
    return updateBloodRequest(
        requestId,
        { status }
    );
};

// Manual start/schedule: sync first so a processing/completed/cancelled request is never revived.
const restartBloodRequest = async (requestId, status) => {
    const ref = db.collection("bloodRequests").doc(requestId);
    const doc = await ref.get();

    if (!doc.exists) {
        throw new Error("Blood request not found.");
    }

    assertCanRestart(
        (await syncEventStatus(ref, doc.data(), "requestDate")).status
    );

    return updateRequestStatus(requestId, status);
};

const scheduleBloodRequest = (requestId) =>
    restartBloodRequest(requestId, DRIVE_STATUS.UPCOMING);

const startBloodRequest = (requestId) =>
    restartBloodRequest(requestId, DRIVE_STATUS.ONGOING);

const completeBloodRequest = (
    requestId
) =>
    updateRequestStatus(
        requestId,
        DRIVE_STATUS.COMPLETED
    );

const postponeBloodRequest = async (
    requestId,
    requestData = {}
) => {
    const ref = db.collection("bloodRequests").doc(requestId);
    const doc = await ref.get();

    if (!doc.exists) {
        throw new Error("Blood request not found.");
    }

    assertCanPostpone(
        (await syncEventStatus(ref, doc.data(), "requestDate")).status
    );

    if (requestData.requestDate) {
        assertDateNotPast(requestData.requestDate);
    }

    if (requestData.requestDate || requestData.startTime || requestData.endTime) {
        const current = doc.data();
        assertWindowNotPast(
            requestData.requestDate || current.requestDate,
            requestData.startTime || current.startTime,
            requestData.endTime || current.endTime
        );
    }

    const updateData = {
        status: DRIVE_STATUS.RESCHEDULED,
    };

    if (requestData.requestDate) {
        updateData.requestDate =
            requestData.requestDate;
    }

    if (requestData.startTime) {
        updateData.startTime =
            requestData.startTime;
    }

    if (requestData.endTime) {
        updateData.endTime =
            requestData.endTime;
    }

    if (requestData.reason) {
        updateData.rescheduleReason =
            requestData.reason;
    }

    return updateBloodRequest(
        requestId,
        updateData
    );
};

const cancelBloodRequest = (
    requestId
) =>
    updateRequestStatus(
        requestId,
        DRIVE_STATUS.CANCELLED
    );

module.exports = {
    createBloodRequest,
    getBloodRequests,
    getBloodRequest,
    updateBloodRequest,
    scheduleBloodRequest,
    startBloodRequest,
    completeBloodRequest,
    postponeBloodRequest,
    cancelBloodRequest,
};