const {
    getAnalyticsReport,
} = require("../services/analyticsService");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const MONTH_NAME_TO_INDEX = {
    january: 0, february: 1, march: 2, april: 3, may: 4,
    june: 5, july: 6, august: 7, september: 8, october: 9,
    november: 10, december: 11,
};

const toMonthIndex = (value) => {
    if (value == null || value === "") return null;

    if (MONTH_NAME_TO_INDEX[String(value).toLowerCase()] !== undefined) {
        return MONTH_NAME_TO_INDEX[String(value).toLowerCase()];
    }

    const numeric = Number(value);
    if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 12) {
        return numeric - 1;
    }

    return null;
};

const getAnalyticsReportController = async (req, res) => {
    try {
        const { period = "monthly", month = null, year = null, from = null, to = null } = req.query;

        if (period !== "monthly" && period !== "yearly" && period !== "custom") {
            return errorResponse(
                res,
                400,
                "Invalid report period. Use monthly, yearly, or custom."
            );
        }

        const cleanYear = year == null || year === "" ? null : Number(year);
        const cleanFrom = from || null;
        const cleanTo = to || null;

        if (cleanYear != null && (!Number.isInteger(cleanYear) || cleanYear < 1900 || cleanYear > 3000)) {
            return errorResponse(res, 400, "Invalid year.");
        }

        const monthIndex = toMonthIndex(month);

        if (period === "monthly" && monthIndex == null) {
            return errorResponse(
                res,
                400,
                "A valid month is required for the monthly report."
            );
        }

        if (period === "monthly" && cleanYear == null) {
            return errorResponse(
                res,
                400,
                "A valid year is required for the monthly report."
            );
        }

        if (period === "yearly" && cleanYear == null) {
            return errorResponse(
                res,
                400,
                "A valid year is required for the yearly report."
            );
        }

        if (period === "custom" && !cleanFrom) {
            return errorResponse(
                res,
                400,
                "A start date is required for the custom range report."
            );
        }

        const report = await getAnalyticsReport({
            period,
            year: cleanYear,
            month: monthIndex,
            from: cleanFrom,
            to: cleanTo,
        });

        return successResponse(
            res,
            200,
            "Analytics report generated successfully.",
            report
        );
    } catch (error) {
        return errorResponse(res, 400, error.message);
    }
};

module.exports = {
    getAnalyticsReportController,
};