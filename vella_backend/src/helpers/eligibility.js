// Pure date / eligibility rules (no Firestore), shared by donor helpers and
// the join services. Kept in sync with the mobile app's donor_status.dart.

const parseDonationDate = (value) => {
    if (!value) return null;

    const trimmed =
        typeof value === "string" ? value.trim() : String(value ?? "");
    if (!trimmed) return null;

    const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
    if (mdy) {
        const parsed = new Date(
            Number(mdy[3]),
            Number(mdy[1]) - 1,
            Number(mdy[2])
        );
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toApiDate = (date) => {
    if (!date) return null;

    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

// True while the 3-month interval after the last donation hasn't passed
// (same rule as the app's nextEligibleDateFrom). Compared by Philippine
// calendar date because Render runs in UTC. No donation on record = false.
const isWithinDonationInterval = (lastDonationDate, now = new Date()) => {
    const last = parseDonationDate(lastDonationDate);
    if (!last) return false;

    const next = new Date(
        last.getFullYear(),
        last.getMonth() + 3,
        last.getDate()
    );
    const today = now.toLocaleDateString("en-CA", {
        timeZone: "Asia/Manila",
    });

    return today < toApiDate(next);
};

// Blood requests use an exact blood-type match (SRS Module 8).
const bloodTypeMatches = (donorBloodType, neededBloodType) => {
    const donor = String(donorBloodType || "").trim().toUpperCase();
    const needed = String(neededBloodType || "").trim().toUpperCase();
    return donor !== "" && donor === needed;
};

module.exports = {
    parseDonationDate,
    toApiDate,
    isWithinDonationInterval,
    bloodTypeMatches,
};
