const { db } = require("../config/firebase");

const getMyActivityStats = async (donorUid) => {
    const [
        donationRecordsSnapshot,
        driveParticipantsSnapshot,
        requestParticipantsSnapshot,
    ] = await Promise.all([
        db
            .collection("donationRecords")
            .where("donorUid", "==", donorUid)
            .get(),
        db
            .collection("driveParticipants")
            .where("donorUid", "==", donorUid)
            .get(),
        db
            .collection("requestParticipants")
            .where("donorUid", "==", donorUid)
            .get(),
    ]);

    let totalDonations = 0;
    for (const doc of donationRecordsSnapshot.docs) {
        totalDonations += 1;
    }

    const joinedDriveIds = [];
    let drivesJoined = 0;
    let drivesCompleted = 0;
    for (const doc of driveParticipantsSnapshot.docs) {
        const participant = doc.data();
        const attendance = participant.attendanceStatus;
        if (attendance === "present" || attendance === "joined") {
            drivesJoined += 1;
            joinedDriveIds.push(doc.id.split("_")[0]);
        }
        if (participant.donationStatus === "donated") {
            drivesCompleted += 1;
        }
    }

    const joinedRequestIds = [];
    let requestsResponded = 0;
    let requestsFulfilled = 0;
    for (const doc of requestParticipantsSnapshot.docs) {
        const participant = doc.data();
        const attendance = participant.attendanceStatus;
        if (attendance === "present" || attendance === "joined") {
            requestsResponded += 1;
            joinedRequestIds.push(doc.id.split("_")[0]);
        }
        if (participant.donationStatus === "donated") {
            requestsFulfilled += 1;
        }
    }

    return {
        totalDonations,
        drivesJoined,
        drivesCompleted,
        requestsResponded,
        requestsFulfilled,
        joinedDriveIds,
        joinedRequestIds,
    };
};

module.exports = {
    getMyActivityStats,
};
