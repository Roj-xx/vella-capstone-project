const { db } = require("../config/firebase");

const { batchFetchDocs } = require("../helpers/firestoreBatch");

const historyTime = (donationDate) => {
    if (!donationDate) return 0;

    const value = String(donationDate).trim();

    const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    if (mdy) {
        return new Date(
            Number(mdy[3]),
            Number(mdy[1]) - 1,
            Number(mdy[2])
        ).getTime();
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
};

const getDonationHistory = async (
    donorUid,
    sort = "newest"
) => {
    const snapshot = await db
        .collection("donationRecords")
        .where("donorUid", "==", donorUid)
        .get();

    const records = snapshot.docs.map((doc) => doc.data());

    const driveIds = records
        .filter((record) => record.donationType === "drive")
        .map((record) => record.referenceId);

    const requestIds = records
        .filter((record) => record.donationType === "request")
        .map((record) => record.referenceId);

    const [drivesMap, requestsMap] = await Promise.all([
        batchFetchDocs("donationDrives", driveIds),
        batchFetchDocs("bloodRequests", requestIds),
    ]);

    const history = records.map((record) => {
        let event = null;

        if (record.donationType === "drive") {
            event = drivesMap[record.referenceId] ?? null;
        }

        if (record.donationType === "request") {
            event = requestsMap[record.referenceId] ?? null;
        }

        return {
            donationDate: record.donationDate,
            donationType: record.donationType,
            title: event?.title ?? (record.donationType === "imported" ? "Past donation" : ""),
            location: event
                ? `${event.venue} · ${event.municipality}`
                : record.donationType === "imported"
                ? record.place || ""
                : "",
            eventStatus: event?.status ?? (record.donationType === "imported" ? "completed" : ""),
        };
    });

    const ascending = sort === "oldest";
    history.sort((a, b) => {
        const diff = historyTime(a.donationDate) - historyTime(b.donationDate);
        return ascending ? diff : -diff;
    });

    return history;
};

// Every donation record, for staff dashboards (one read instead of one
// request per drive and blood request).
const getAllDonationRecords = async () => {
    const snapshot = await db.collection("donationRecords").get();
    return snapshot.docs.map((doc) => {
        const record = doc.data();
        return {
            donationId: doc.id,
            donorUid: record.donorUid,
            donationType: record.donationType,
            referenceId: record.referenceId,
            donationDate: record.donationDate,
            bloodStatus: record.bloodStatus ?? null,
        };
    });
};

module.exports = {
    getDonationHistory,
    getAllDonationRecords,
};