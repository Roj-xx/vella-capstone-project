export function getDonorStatusText(donor) {
  if (donor.gallooneerStatus === "verified") return "Verified";
  if (donor.gallooneerStatus === "awaiting") return "Awaiting verification";
  return `In progress · ${donor.verifiedDonations} of 8`;
}

export function filterDonorRewards(donors, { search = "", status = "All", level = "All" } = {}) {
  const query = search.trim().toLowerCase();
  return donors.filter((donor) => {
    const matchesSearch = donor.fullName.toLowerCase().includes(query);
    const matchesStatus = status === "All"
      || (status === "Awaiting verification" ? donor.gallooneerStatus === "awaiting"
        : status === "Verified" ? donor.gallooneerStatus === "verified"
          : donor.gallooneerStatus === "in_progress");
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

export function getLeaderboardMetric(donor, category, period) {
  if (category === "Overall XP") return period === "monthly" ? donor.monthlyXp : donor.totalXp;
  if (category === "Blood Donations") return period === "monthly" ? (donor.monthlyVerifiedDonations ?? donor.verifiedDonations) : donor.verifiedDonations;
  if (category === "Referrals") return period === "monthly" ? (donor.monthlyReferrals ?? donor.referrals) : donor.referrals;
  return period === "monthly" ? (donor.monthlyLessonsCompleted ?? donor.lessonsCompleted) : donor.lessonsCompleted;
}

export function getRankedLeaderboardRows(donors, category, period) {
  const rows = donors
    .filter((donor) => donor.leaderboardOptIn)
    .map((donor) => ({ ...donor, metricValue: getLeaderboardMetric(donor, category, period) }))
    .filter((donor) => Number.isFinite(donor.metricValue))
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
