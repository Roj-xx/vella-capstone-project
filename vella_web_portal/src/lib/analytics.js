import api from "../services/api";

// Query-string friendly month names for the backend endpoint (monthly reports).
const MONTH_NAME_TO_NUM = {
  January: "01",
  February: "02",
  March: "03",
  April: "04",
  May: "05",
  June: "06",
  July: "07",
  August: "08",
  September: "09",
  October: "10",
  November: "11",
  December: "12",
};

const MONTH_NUM_TO_NAME = Object.entries(MONTH_NAME_TO_NUM).reduce(
  (acc, [name, num]) => ({ ...acc, [num]: name }),
  {}
);

const NUM_TO_MONTH = Object.keys(MONTH_NAME_TO_NUM).reduce(
  (acc, name, idx) => ({ ...acc, [idx]: name }),
  {}
);

export const monthIndexToName = (index) => NUM_TO_MONTH[index] || "";

// Parses a month label like "August 2026" into { year, monthName }.
export const parseMonthLabel = (label) => {
  const [monthName, year] = (label || "").trim().split(/\s+/);
  return { year: Number(year), monthName };
};

// Fetches the consolidated analytics report for the given period selection.
// period: "monthly" | "yearly" | "custom"
//   monthly -> { period, year, monthName }
//   yearly  -> { period, year }
//   custom  -> { period, from, to } (ISO "YYYY-MM-DD")
export const fetchAnalyticsReport = async ({
  period,
  year,
  monthName,
  from,
  to,
} = {}) => {
  const params = new URLSearchParams({ period });

  if (period === "monthly") {
    params.set("year", String(year));
    params.set("month", MONTH_NAME_TO_NUM[monthName] || "");
  } else if (period === "yearly") {
    params.set("year", String(year));
  } else if (period === "custom") {
    if (from) params.set("from", from);
    if (to) params.set("to", to);
  }

  const response = await api.get(`/analytics/report?${params.toString()}`);
  return response.data?.data || null;
};

export const MONTH_NAME_TO_NUM_EXPORT = MONTH_NAME_TO_NUM;
export const MONTH_NUM_TO_NAME_EXPORT = MONTH_NUM_TO_NAME;