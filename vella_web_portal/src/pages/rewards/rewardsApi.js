import api from "../../services/api";
import { sortDonorRewards } from "./rewardsUtils";

const data = (response) => response.data?.data;

// API errors carry a readable message; fall back to a generic one.
export const errorMessage = (error, fallback = "Something went wrong. Please retry.") =>
  error?.response?.data?.message || fallback;

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", { month: "long", day: "2-digit", year: "numeric" });
};

// Backend staff row -> the row shape the rewards components render.
const toDonorRow = (row) => ({
  id: row.uid,
  fullName: row.fullName,
  username: row.displayName,
  level: row.level,
  totalXp: row.totalXp,
  monthlyXp: row.monthlyXp,
  verifiedDonations: row.verifiedDonations,
  referrals: row.successfulReferrals,
  monthlyReferrals: row.monthlyReferrals,
  quizzesPassed: row.quizzesPassed,
  monthlyQuizzesPassed: row.monthlyQuizzesPassed,
  leaderboardOptIn: row.leaderboardOptIn,
  galloonerStatus: row.galloonerStatus,
  galloonerQualifiedAt: row.galloonerQualifiedAt,
  galloonerVerifiedAt: row.galloonerVerifiedAt,
  galloonerVerifiedBy: row.galloonerVerifiedBy,
});

// Gallooner card rows: awaiting shows the 8th donation date, verified shows
// the verification date.
export const toMilestoneRow = (donor) => ({
  id: donor.id,
  name: donor.fullName,
  level: donor.level,
  progress: "8 of 8",
  verifiedDonations: donor.verifiedDonations,
  date: formatDate(donor.galloonerStatus === "verified" ? donor.galloonerVerifiedAt : donor.galloonerQualifiedAt),
  verifiedBy: donor.galloonerVerifiedBy,
});

export async function fetchDonorRewards() {
  return sortDonorRewards((data(await api.get("/rewards/donors")) || []).map(toDonorRow), "totalXp-desc");
}

export async function fetchRecognition() {
  return data(await api.get("/rewards/recognition"));
}

export async function fetchDonorDetail(uid) {
  return data(await api.get(`/rewards/donors/${encodeURIComponent(uid)}`));
}

export async function fetchVerifiedDonations(uid) {
  const rows = data(await api.get(`/rewards/donors/${encodeURIComponent(uid)}/donations`)) || [];
  return rows.map((row) => ({ ...row, id: `${uid}-${row.sequenceNo}`, donorId: uid }));
}

export async function verifyGallooners(uids) {
  return data(await api.post("/rewards/gallooners/verify", { uids }));
}

export async function createRecognitionEvent(fields) {
  return data(await api.post("/rewards/recognition/events", fields));
}

export async function updateRecognitionEvent(eventId, changes, notice) {
  return data(await api.put(`/rewards/recognition/events/${encodeURIComponent(eventId)}`, { changes, notice }));
}

export async function sendInvitations(eventId, uids, message) {
  return data(await api.post(`/rewards/recognition/events/${encodeURIComponent(eventId)}/invitations`, { uids, message }));
}

export async function sendReminders(eventId, uids, message) {
  return data(await api.post(`/rewards/recognition/events/${encodeURIComponent(eventId)}/reminders`, { uids, message }));
}
