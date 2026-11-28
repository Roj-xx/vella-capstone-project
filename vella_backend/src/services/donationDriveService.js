const { db, FieldValue } = require("../config/firebase");

const { DRIVE_STATUS } = require("../constants/enums");
const {
    syncEventStatus,
    assertCanPostpone,
    assertDateNotPast,
    assertWindowNotPast,
    assertCanRestart,
} = require("./eventStatusSync");
const { announceNewEvent } = require("./eventBroadcastService");
const { sendSilentRefresh } = require("./notificationService");

const refresh = () => void sendSilentRefresh().catch(() => {});

const createDonationDrive = async (adminUid, driveData) => {
    const driveRef = db.collection("donationDrives").doc();

    await driveRef.set({
        title: driveData.title,
        bannerImage: driveData.bannerImage || "",
        description: driveData.description || "",

        municipality: driveData.municipality,
        venue: driveData.venue,

        driveDate: driveData.driveDate,

        startTime: driveData.startTime,
        endTime: driveData.endTime,

        targetDonors: driveData.targetDonors,

        registeredCount: 0,
        attendanceCount: 0,
        successfulDonationCount: 0,

        status: DRIVE_STATUS.UPCOMING,

        createdBy: adminUid,

        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
    });

    const createdDrive = await driveRef.get();

    announceNewEvent("drive", createdDrive.id, createdDrive.data()).catch(() => {});
    refresh();

    return {
        driveId: createdDrive.id,
        ...createdDrive.data(),
    };
};

const getDonationDrives = async (status) => {
    let query = db.collection("donationDrives");

    if (status) {
        query = query.where("status", "==", status);
    }

    const snapshot = await query
        .orderBy("driveDate", "asc")
        .get();

    return Promise.all(
        snapshot.docs.map(async (doc) => ({
            driveId: doc.id,
            ...(await syncEventStatus(doc.ref, doc.data(), "driveDate")),
        }))
    );
};

const getDonationDrive = async (driveId) => {
    const driveDoc = await db
        .collection("donationDrives")
        .doc(driveId)
        .get();

    if (!driveDoc.exists) {
        throw new Error("Donation drive not found.");
    }

    return {
        driveId: driveDoc.id,
        ...(await syncEventStatus(driveDoc.ref, driveDoc.data(), "driveDate")),
    };
};

const updateDonationDrive = async (
    driveId,
    driveData
) => {
    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    const driveDoc = await driveRef.get();

    if (!driveDoc.exists) {
        throw new Error("Donation drive not found.");
    }

    const currentDrive = driveDoc.data();

    if (
        driveData.driveDate !== undefined &&
        driveData.driveDate !== currentDrive.driveDate
    ) {
        assertDateNotPast(driveData.driveDate);
    }

    const updatedDrive = {
        ...currentDrive,
    };

    const allowedFields = [
        "title",
        "bannerImage",
        "description",
        "municipality",
        "venue",
        "driveDate",
        "startTime",
        "endTime",
        "targetDonors",
    ];

    allowedFields.forEach((field) => {
        if (driveData[field] !== undefined) {
            updatedDrive[field] = driveData[field];
        }
    });

    updatedDrive.updatedAt =
        FieldValue.serverTimestamp();

    await driveRef.update(updatedDrive);

    const updatedDoc = await driveRef.get();
    refresh();

    return {
        driveId: updatedDoc.id,
        ...updatedDoc.data(),
    };
};

const updateDriveStatus = async (
    driveId,
    status
) => {
    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    const driveDoc = await driveRef.get();

    if (!driveDoc.exists) {
        throw new Error("Donation drive not found.");
    }

    await driveRef.update({
        status,
        updatedAt: FieldValue.serverTimestamp(),
    });

    const updatedDoc = await driveRef.get();
    refresh();

    return {
        driveId: updatedDoc.id,
        ...updatedDoc.data(),
    };
};

// Manual start/schedule: sync first so a processing/completed/cancelled drive is never revived.
const restartDonationDrive = async (driveId, status) => {
    const driveRef = db.collection("donationDrives").doc(driveId);
    const driveDoc = await driveRef.get();

    if (!driveDoc.exists) {
        throw new Error("Donation drive not found.");
    }

    assertCanRestart(
        (await syncEventStatus(driveRef, driveDoc.data(), "driveDate")).status
    );

    return updateDriveStatus(driveId, status);
};

const startDonationDrive = async (driveId) =>
    restartDonationDrive(driveId, DRIVE_STATUS.ONGOING);

const completeDonationDrive = async (
    driveId
) =>
    updateDriveStatus(
        driveId,
        DRIVE_STATUS.COMPLETED
    );

const postponeDonationDrive = async (
    driveId,
    driveData
) => {
    const driveRef = db
        .collection("donationDrives")
        .doc(driveId);

    const driveDoc = await driveRef.get();

    if (!driveDoc.exists) {
        throw new Error("Donation drive not found.");
    }

    assertCanPostpone(
        (await syncEventStatus(driveRef, driveDoc.data(), "driveDate")).status
    );

    if (driveData.driveDate !== undefined) {
        assertDateNotPast(driveData.driveDate);
    }

    if (
        driveData.driveDate !== undefined ||
        driveData.startTime !== undefined ||
        driveData.endTime !== undefined
    ) {
        const current = driveDoc.data();
        assertWindowNotPast(
            driveData.driveDate ?? current.driveDate,
            driveData.startTime ?? current.startTime,
            driveData.endTime ?? current.endTime
        );
    }

    const updatedDrive = {
        status: "rescheduled",
        updatedAt: FieldValue.serverTimestamp(),
    };

    if (driveData.driveDate !== undefined) {
        updatedDrive.driveDate = driveData.driveDate;
    }

    if (driveData.startTime !== undefined) {
        updatedDrive.startTime = driveData.startTime;
    }

    if (driveData.endTime !== undefined) {
        updatedDrive.endTime = driveData.endTime;
    }

    await driveRef.update(updatedDrive);

    const updatedDoc = await driveRef.get();
    refresh();

    return {
        driveId: updatedDoc.id,
        ...updatedDoc.data(),
    };
};

const cancelDonationDrive = async (
    driveId
) =>
    updateDriveStatus(
        driveId,
        DRIVE_STATUS.CANCELLED
    );

const scheduleDonationDrive = async (driveId) =>
    restartDonationDrive(driveId, DRIVE_STATUS.UPCOMING);

module.exports = {
    createDonationDrive,
    getDonationDrives,
    getDonationDrive,
    updateDonationDrive,
    startDonationDrive,
    completeDonationDrive,
    postponeDonationDrive,
    cancelDonationDrive,
    scheduleDonationDrive,
};