export function getDonorStatusText(donor) {
  if (donor.galloonerStatus === "verified") return "Verified";
  if (donor.galloonerStatus === "awaiting") return "Awaiting verification";
  return `In progress · ${donor.verifiedDonations} of 8`;
}

export function filterDonorRewards(donors, { search = "", status = "All", level = "All" } = {}) {
  const query = search.trim().toLowerCase();
  return donors.filter((donor) => {
    const matchesSearch = donor.fullName.toLowerCase().includes(query);
    const matchesStatus = status === "All"
      || (status === "Awaiting verification" ? donor.galloonerStatus === "awaiting"
        : status === "Verified" ? donor.galloonerStatus === "verified"
          : donor.galloonerStatus === "in_progress");
    const matchesLevel = level === "All" || donor.level === Number(level);
    return matchesSearch && matchesStatus && matchesLevel;
  });
}

export function sortDonorRewards(donors, sort) {
  const rows = [...donors];
  const byName = (a, b) => a.fullName.localeCompare(b.fullName);
  if (sort === "totalXp-asc") return rows.sort((a, b) => a.totalXp - b.totalXp || byName(a, b));
  if (sort === "name-asc") return rows.sort(byName);
  if (sort === "verifiedDonations-asc") return rows.sort((a, b) => a.verifiedDonations - b.verifiedDonations || byName(a, b));
  if (sort === "verifiedDonations-desc") return rows.sort((a, b) => b.verifiedDonations - a.verifiedDonations || byName(a, b));
  if (sort === "level-asc") return rows.sort((a, b) => a.level - b.level || byName(a, b));
  if (sort === "level-desc") return rows.sort((a, b) => b.level - a.level || byName(a, b));
  return rows.sort((a, b) => b.totalXp - a.totalXp || byName(a, b));
}

// Blood donations are ranked all-time only (rankings must not suggest
// donating more often than medically allowed).
export const periodFor = (category, period) => category === "Blood Donations" ? "allTime" : period;

export function getLeaderboardMetric(donor, category, period) {
  const monthly = periodFor(category, period) === "monthly";
  if (category === "Overall XP") return monthly ? donor.monthlyXp : donor.totalXp;
  if (category === "Blood Donations") return donor.verifiedDonations;
  if (category === "Referrals") return monthly ? donor.monthlyReferrals : donor.referrals;
  return monthly ? donor.monthlyQuizzesPassed : donor.quizzesPassed;
}

export function formatLeaderboardMetric(value, category) {
  const unit = {
    "Overall XP": ["XP", "XP"],
    "Blood Donations": ["donation", "donations"],
    Referrals: ["referral", "referrals"],
    Learning: ["quiz", "quizzes"],
  }[category] || ["", ""];
  return `${value.toLocaleString()} ${value === 1 ? unit[0] : unit[1]}`;
}

export function getRankedLeaderboardRows(donors, category, period) {
  const rows = donors
    .filter((donor) => donor.leaderboardOptIn)
    .map((donor) => ({ ...donor, metricValue: getLeaderboardMetric(donor, category, period) }))
    .filter((donor) => Number.isFinite(donor.metricValue) && donor.metricValue > 0)
    .sort((a, b) => b.metricValue - a.metricValue || a.username.localeCompare(b.username));

  let previousMetric;
  let previousRank = 0;
  return rows.map((donor, index) => {
    const rank = donor.metricValue === previousMetric ? previousRank : index + 1;
    previousMetric = donor.metricValue;
    previousRank = rank;
    return { ...donor, rank };
  });
}
