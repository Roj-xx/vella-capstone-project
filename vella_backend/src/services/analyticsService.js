const { db, FieldValue } = require("../config/firebase");
const { effectiveStatusOf } = require("./eventStatusSync");

// Standard blood-type roster in the same display order the Dashboard's Blood
// Stock Overview uses. (constants/enums exports BLOOD_TYPES as an object enum,
// so the report defines its own ordered list of the 8 collectable types.)
const BLOOD_TYPES = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

// Monthly collection target — the hospital stores up to 15 bags per blood
// type (8 types), so the report uses 120 as the monthly target.
const MONTHLY_TARGET = 120;

const MONTH_LABELS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const MONTH_FULL_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const ZERO_MONTHS = () => Array(12).fill(null);

// A month is closed CLOSE_GRACE_DAYS into the next month, which leaves time for
// donations to be verified late. Closing saves a record of that month in
// reportPeriods/{YYYY-MM}: the figures at closing, when it closed, and each
// later revision. The report itself always shows the current records, so
// donations imported or corrected after closing are reflected.
const CLOSE_GRACE_DAYS = 5;

// JSON with sorted keys, so two summaries compare equal whatever their key order.
const stable = (value) =>
    JSON.stringify(value, (key, item) =>
        item && typeof item === "object" && !Array.isArray(item)
            ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)))
            : item
    );

const manilaToday = (now = new Date()) =>
    now.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

const periodKey = (year, month) => `${year}-${String(month + 1).padStart(2, "0")}`;

// year and month (0-based) of a report month that is ready to close.
const isMonthClosable = (year, month, today = manilaToday()) => {
    const closeOn = new Date(Date.UTC(year, month + 1, 1 + CLOSE_GRACE_DAYS)).toISOString().slice(0, 10);
    return today >= closeOn;
};

// Month-end estimate from the pace so far: only for the current month, and
// not in its first two days, when one day of data says very little.
const projectMonthEnd = (units, year, month, today = manilaToday()) => {
    const [y, m, d] = today.split("-").map(Number);
    if (y !== year || m - 1 !== month || d < 3) return null;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return Math.round((units / d) * daysInMonth);
};

// Converts an ISO "YYYY-MM-DD" date string into the month index (0-based) or
// returns -1 when the string is not parseable. The donation date convention
// mirrors drive.driveDate / request.requestDate ("YYYY-MM-DD", no timezone).
const monthIndexOf = (isoDate) => {
    if (!isoDate) return -1;
    const match = /^(\d{4})-(\d{2})/.exec(String(isoDate));
    if (!match) return -1;
    return Number(match[2]) - 1;
};

const yearOf = (isoDate) => {
    if (!isoDate) return -1;
    const match = /^(\d{4})/.exec(String(isoDate));
    return match ? Number(match[1]) : -1;
};

const dateInRange = (isoDate, { year, month, from, to }) => {
    if (!isoDate) return false;
    const y = yearOf(isoDate);

    if (year != null) {
        if (y !== year) return false;
        if (month != null && monthIndexOf(isoDate) !== month) return false;
        return true;
    }

    if (from || to) {
        if (from && isoDate < from) return false;
        if (to && isoDate > to) return false;
        return true;
    }

    return true;
};

// Builds the per-blood-type unit counts from verified donation records. The
// donation record itself has no blood type, so it is joined through the donor
// document (records whose donor has no standard blood type are not counted).
const countByBloodType = (records, bloodTypeByUid) => {
    const counts = Object.fromEntries(BLOOD_TYPES.map((t) => [t, 0]));

    records.forEach((record) => {
        const bloodType = bloodTypeByUid.get(record.donorUid);
        if (bloodType && counts[bloodType] !== undefined) {
            counts[bloodType] += 1;
        }
    });

    return BLOOD_TYPES.map((type) => ({ type, units: counts[type] }));
};

const pickExtreme = (bloodTypes, kind) => {
    const withUnits = bloodTypes.filter((b) => b.units > 0);
    if (withUnits.length === 0) return null;

    if (kind === "most") {
        return withUnits.reduce((a, b) => (b.units > a.units ? b : a));
    }
    return withUnits.reduce((a, b) => (b.units < a.units ? b : a));
};

const toDriveActivity = (drive) => ({
    driveId: drive.driveId,
    title: drive.title || "",
    image: drive.bannerImage || "",
    municipality: drive.municipality || "",
    venue: drive.venue || "",
    location:
        [drive.venue, drive.municipality].filter(Boolean).join(", ") || "",
    date: drive.driveDate || "",
    time:
        [drive.startTime, drive.endTime].filter(Boolean).length === 2
            ? `${drive.startTime} - ${drive.endTime}`
            : drive.startTime || "",
    attended: drive.attendanceCount || 0,
    units: drive.successfulDonationCount || 0,
    status: effectiveStatusOf(drive, "driveDate") || "",
});

const toRequestActivity = (request) => ({
    requestId: request.requestId,
    title: request.title || "",
    bloodType: request.bloodTypeNeeded || "",
    municipality: request.municipality || "",
    venue: request.venue || "",
    location:
        [request.venue, request.municipality].filter(Boolean).join(", ") || "",
    date: request.requestDate || "",
    time:
        [request.startTime, request.endTime].filter(Boolean).length === 2
            ? `${request.startTime} - ${request.endTime}`
            : request.startTime || "",
    attended: request.attendanceCount || 0,
    units: request.successfulDonationCount || 0,
    status: effectiveStatusOf(request, "requestDate") || "",
});

// Sums the attendance (present donors) per month for a set of date-carrying
// documents (drives or requests).
const attendanceByMonth = (items, getDate) => {
    const totals = ZERO_MONTHS();

    items.forEach((item) => {
        const month = monthIndexOf(getDate(item));
        if (month >= 0) {
            totals[month] = (totals[month] || 0) + (item.attendanceCount || 0);
        }
    });

    return totals;
};

const buildTrend = (records, year) => {
    const drives = ZERO_MONTHS();
    const requests = ZERO_MONTHS();
    const imported = ZERO_MONTHS(); // past donations added from a spreadsheet

    records.forEach((record) => {
        const month = monthIndexOf(record.donationDate);
        if (month < 0) return;
        if (record.donationType === "drive") {
            drives[month] = (drives[month] || 0) + 1;
        } else if (record.donationType === "imported") {
            imported[month] = (imported[month] || 0) + 1;
        } else {
            requests[month] = (requests[month] || 0) + 1;
        }
    });

    // Only months that actually have data are non-null (matches the current
    // page behavior where future months are null).
    return {
        year,
        months: MONTH_LABELS,
        drives,
        requests,
        imported,
        combined: drives.map((v, i) =>
            v != null || requests[i] != null || imported[i] != null
                ? (v || 0) + (requests[i] || 0) + (imported[i] || 0)
                : null
        ),
    };
};

const buildTurnout = (drives, requests) => ({
    months: MONTH_LABELS,
    drives: attendanceByMonth(drives, (d) => d.driveDate),
    requests: attendanceByMonth(requests, (r) => r.requestDate),
});

// True when a drive/request date is present in the report period.
const activityInPeriod = (date, period) => {
    if (!date) return false;
    const y = yearOf(date);

    if (period.year != null) {
        if (y !== period.year) return false;
        if (period.month != null && monthIndexOf(date) !== period.month) {
            return false;
        }
        return true;
    }

    if (period.from || period.to) {
        if (period.from && date < period.from) return false;
        if (period.to && date > period.to) return false;
        return true;
    }

    return true;
};

const getAnalyticsReport = async ({
    period, // "monthly" | "yearly" | "custom"
    year = null,
    month = null, // 0-based month index
    from = null,
    to = null,
    now = new Date(),
} = {}) => {
    const [driveSnapshot, requestSnapshot, donorSnapshot, donationSnapshot] =
        await Promise.all([
            db.collection("donationDrives").get(),
            db.collection("bloodRequests").get(),
            db.collection("donors").get(),
            // Only verified donations count toward collection totals — a
            // record may be "collected" but not yet verified into stock.
            db
                .collection("donationRecords")
                .where("bloodStatus", "==", "verified")
                .get(),
        ]);

    const allDrives = driveSnapshot.docs.map((doc) => ({
        driveId: doc.id,
        ...doc.data(),
    }));
    const allRequests = requestSnapshot.docs.map((doc) => ({
        requestId: doc.id,
        ...doc.data(),
    }));

    // Donor UID -> blood type, for joining verified records to a blood type.
    const bloodTypeByUid = new Map(
        donorSnapshot.docs.map((doc) => [doc.id, doc.data().bloodType])
    );

    const allRecords = donationSnapshot.docs.map((doc) => doc.data());

    // ---- trend / turnout always represent a full calendar year ----
    const trendYear =
        year != null ? year : from ? yearOf(from) : new Date().getFullYear();

    const verifiedRecords = allRecords.filter((record) =>
        dateInRange(record.donationDate, { year: trendYear, month: null })
    );
    const trend = buildTrend(verifiedRecords, trendYear);

    const turnoutDrives = allDrives.filter((d) =>
        activityInPeriod(d.driveDate, { year: trendYear })
    );
    const turnoutRequests = allRequests.filter((r) =>
        activityInPeriod(r.requestDate, { year: trendYear })
    );
    const turnout = buildTurnout(turnoutDrives, turnoutRequests);

    // ---- period-scoped summary + activities ----
    const periodScope = {
        year: year != null ? year : null,
        month,
        from,
        to,
    };

    const periodRecords = allRecords.filter((record) =>
        dateInRange(record.donationDate, periodScope)
    );

    const bloodTypes = countByBloodType(periodRecords, bloodTypeByUid);
    const totalCollected = bloodTypes.reduce((sum, b) => sum + b.units, 0);

    // Activity lists include everything scheduled within the selected period,
    // regardless of status, so admins can see both completed and upcoming work.
    const performanceDrives = allDrives.filter((d) =>
        activityInPeriod(d.driveDate, periodScope)
    );
    const performanceRequests = allRequests.filter((r) =>
        activityInPeriod(r.requestDate, periodScope)
    );

    const drives = performanceDrives.map(toDriveActivity);
    const requests = performanceRequests.map(toRequestActivity);

    // ---- available filters (populates the month/year dropdowns) ----
    const yearSet = new Set(
        [
            ...[...allDrives, ...allRequests].map((item) =>
                yearOf(item.driveDate || item.requestDate)
            ),
            ...allRecords.map((record) => yearOf(record.donationDate)),
        ]
            .filter((y) => y > 0)
    );
    const availableYears = [...yearSet].sort((a, b) => b - a);

    // Month dropdown lists the full 12 months of the report year so months
    // without data (e.g. the current month) stay selectable and navigable.
    const availableMonths = MONTH_FULL_NAMES.map((name) => `${name} ${trendYear}`);

    // ---- closed months: keep a record and note revisions; the open month gets a projection ----
    let summary = {
        bloodTypes,
        totalCollected,
        monthlyTarget: MONTHLY_TARGET,
        remaining: Math.max(0, MONTHLY_TARGET - totalCollected),
        mostCollected: pickExtreme(bloodTypes, "most"),
        lowestCollection: pickExtreme(bloodTypes, "lowest"),
    };
    let closedAt = null;
    let revisedAt = null;
    if (period === "monthly" && year != null && month != null) {
        const today = manilaToday(now);
        if (isMonthClosable(year, month, today)) {
            const ref = db.collection("reportPeriods").doc(periodKey(year, month));
            const existing = await ref.get();
            if (!existing.exists) {
                try {
                    await ref.create({
                        year,
                        month,
                        summary,
                        closedSummary: summary,
                        closedAt: FieldValue.serverTimestamp(),
                        revisions: 0,
                    });
                    closedAt = now.toISOString();
                } catch (error) {
                    if (error.code !== 6) throw error; // closed by another request just now
                }
            } else {
                const saved = existing.data();
                closedAt = saved.closedAt?.toDate?.().toISOString() ?? null;
                if (stable(saved.summary) !== stable(summary)) {
                    // Records dated in this month changed after it closed (late import,
                    // correction, deferral): the report shows them and the change is noted.
                    await ref.update({
                        summary,
                        revisedAt: FieldValue.serverTimestamp(),
                        revisions: FieldValue.increment(1),
                    });
                    revisedAt = now.toISOString();
                } else {
                    revisedAt = saved.revisedAt?.toDate?.().toISOString() ?? null;
                }
            }
        } else {
            summary = { ...summary, projectedMonthEnd: projectMonthEnd(totalCollected, year, month, today) };
        }
    }

    return {
        period,
        selected: {
            closed: closedAt !== null,
            closedAt,
            revisedAt,
            period,
            year: period === "yearly" ? year : null,
            month: period === "monthly" ? month : null,
            from: period === "custom" ? from : null,
            to: period === "custom" ? to : null,
            trendYear: trend.year,
        },
        summary,
        activities: {
            drives,
            requests,
            total: drives.length + requests.length,
            driveCount: drives.length,
            requestCount: requests.length,
        },
        trend,
        turnout,
        filters: {
            availableYears,
            availableMonths,
        },
    };
};

// Closes a finished month if nobody has opened its report yet (called from the
    // staff alert check, which runs while staff use the portal).
const closeMonthIfDue = async (year, month, now = new Date()) => {
    if (!isMonthClosable(year, month, manilaToday(now))) return false;
    const existing = await db.collection("reportPeriods").doc(periodKey(year, month)).get();
    if (existing.exists) return false;
    await getAnalyticsReport({ period: "monthly", year, month, now });
    return true;
};

module.exports = {
    isMonthClosable,
    projectMonthEnd,
    closeMonthIfDue,
    getAnalyticsReport,
    MONTH_FULL_NAMES,
};