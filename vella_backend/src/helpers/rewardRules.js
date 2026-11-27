// Pure reward rules (no Firestore) from the Rewards Hub workflow, approved
// 2026-11-27. Rewards are always derived from verified source records, so a
// donation, referral or quiz can never be counted twice.

const { parseDonationDate, toApiDate } = require("./eligibility");

const XP = { donation: 100, referral: 25, quiz: 10 };
const QUIZ_PASS_RATIO = 0.8;
const LEVEL_STARTS = [0, 100, 250, 500, 1000];
const GALLOONER_DONATIONS = 8;
const BADGE_TIERS = {
    donations: [3, 5, 8],
    referrals: [10, 25, 50],
    quizzes: [5, 15, 30],
};
const TIER_NAMES = ["bronze", "silver", "gold"];

const toDay = (value) => {
    if (!value) return null;
    if (typeof value.toDate === "function") value = value.toDate();
    if (value instanceof Date) {
        return Number.isNaN(value.getTime())
            ? null
            : value.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
    }
    return toApiDate(parseDonationDate(value));
};

const levelInfo = (totalXp) => {
    const index = Math.max(
        0,
        LEVEL_STARTS.findLastIndex((start) => totalXp >= start)
    );
    const isMax = index === LEVEL_STARTS.length - 1;
    return {
        level: index + 1,
        levelStartXp: LEVEL_STARTS[index],
        nextLevelXp: isMax ? null : LEVEL_STARTS[index + 1],
        xpToNextLevel: isMax ? 0 : LEVEL_STARTS[index + 1] - totalXp,
    };
};

const byDate = (a, b) => String(a.date).localeCompare(String(b.date));

const badgesFor = (category, verifiedItems) => {
    const sorted = [...verifiedItems].sort(byDate);
    return BADGE_TIERS[category].map((threshold, i) => ({
        category,
        tier: TIER_NAMES[i],
        threshold,
        progress: Math.min(sorted.length, threshold),
        unlockedAt:
            sorted.length >= threshold ? sorted[threshold - 1].date : null,
    }));
};

// donations: [{ id, date, verified }]  (verified=false means awaiting staff)
// referrals: [{ id, date, verified }]  (verified once the referred donor's
//            first donation is verified; date = that donation's date)
// quizzes:   [{ id, date }]            (only passed quizzes)
// gallooner: { verifiedAt, verifiedBy } | null
const buildRewards = ({ donations = [], referrals = [], quizzes = [], gallooner = null }) => {
    const history = [
        ...donations.map((d) => ({
            source: "donation",
            sourceId: d.id,
            xp: XP.donation,
            date: d.date,
            status: d.verified ? "verified" : "pending",
        })),
        ...referrals.map((r) => ({
            source: "referral",
            sourceId: r.id,
            xp: XP.referral,
            date: r.date,
            status: r.verified ? "verified" : "pending",
        })),
        ...quizzes.map((q) => ({
            source: "quiz",
            sourceId: q.id,
            xp: XP.quiz,
            date: q.date,
            status: "verified",
        })),
    ].sort((a, b) => -byDate(a, b));

    const verified = (source) =>
        history.filter((h) => h.source === source && h.status === "verified");
    const verifiedDonations = verified("donation");
    const verifiedReferrals = verified("referral");
    const passedQuizzes = verified("quiz");
    const totalXp = history
        .filter((h) => h.status === "verified")
        .reduce((sum, h) => sum + h.xp, 0);

    let galloonerStatus = "in_progress";
    if (gallooner?.verifiedAt) galloonerStatus = "verified";
    else if (verifiedDonations.length >= GALLOONER_DONATIONS) galloonerStatus = "awaiting";

    return {
        totalXp,
        ...levelInfo(totalXp),
        verifiedDonations: verifiedDonations.length,
        successfulReferrals: verifiedReferrals.length,
        quizzesPassed: passedQuizzes.length,
        galloonerStatus,
        galloonerVerifiedAt: gallooner?.verifiedAt ?? null,
        galloonerVerifiedBy: gallooner?.verifiedBy ?? null,
        badges: [
            ...badgesFor("donations", verifiedDonations),
            ...badgesFor("referrals", verifiedReferrals),
            ...badgesFor("quizzes", passedQuizzes),
        ],
        history,
    };
};

const CATEGORY_SOURCE = {
    bloodDonations: "donation",
    referrals: "referral",
    learning: "quiz",
};

// Score for a leaderboard category. Monthly counts only verified activity
// dated in the given "YYYY-MM" month; it never changes the donor's totals.
const scoreFor = (rewards, category, period, month) => {
    const items = (rewards?.history || []).filter(
        (h) =>
            h.status === "verified" &&
            (period !== "monthly" || String(h.date).startsWith(month))
    );
    if (category === "overallXp") return items.reduce((sum, h) => sum + h.xp, 0);
    return items.filter((h) => h.source === CATEGORY_SOURCE[category]).length;
};

// Highest first; equal scores share a rank (1, 2, 2, 4); ties listed by name.
const rankRows = (rows) => {
    const sorted = [...rows].sort(
        (a, b) => b.score - a.score || a.displayName.localeCompare(b.displayName)
    );
    let previous;
    let rank = 0;
    return sorted.map((row, index) => {
        if (row.score !== previous) rank = index + 1;
        previous = row.score;
        return { ...row, rank };
    });
};

const quizPassed = (correct, total) =>
    Number.isInteger(correct) &&
    Number.isInteger(total) &&
    total > 0 &&
    correct >= 0 &&
    correct <= total &&
    correct / total >= QUIZ_PASS_RATIO;

const TIER_LABEL = { bronze: "Bronze", silver: "Silver", gold: "Gold" };
const BADGE_LABEL = { donations: "Blood Donations", referrals: "Successful Referrals", quizzes: "Learning Quizzes" };

// Donor notifications for what changed between two reward snapshots
// (SRS 9.2, 12.3). No snapshot before means nothing to compare: no messages.
const rewardChanges = (before, after) => {
    if (!before || !after) return [];
    const changes = [];
    const gained = (field) => (after[field] || 0) - (before[field] || 0);

    if (gained("verifiedDonations") > 0) {
        changes.push({
            type: "donation_recorded",
            title: "Donation recorded",
            message: `Thank you! Your donation was recorded and you earned ${gained("verifiedDonations") * XP.donation} XP.`,
        });
    }
    if (gained("successfulReferrals") > 0) {
        changes.push({
            type: "referral_completed",
            title: "Referral completed",
            message: `A donor you referred completed their first donation. You earned ${gained("successfulReferrals") * XP.referral} XP.`,
        });
    }
    if (after.level > before.level) {
        changes.push({
            type: "level_up",
            title: `You reached Level ${after.level}`,
            message: `You now have ${after.totalXp} XP. Thank you for helping save lives.`,
        });
    }
    const unlockedBefore = new Set(
        (before.badges || []).filter((b) => b.unlockedAt).map((b) => `${b.category}:${b.tier}`)
    );
    (after.badges || [])
        .filter((b) => b.unlockedAt && !unlockedBefore.has(`${b.category}:${b.tier}`))
        .forEach((b) =>
            changes.push({
                type: "badge_unlocked",
                title: "Badge unlocked",
                message: `You earned the ${TIER_LABEL[b.tier]} ${BADGE_LABEL[b.category]} badge.`,
            })
        );
    if (before.galloonerStatus !== "awaiting" && after.galloonerStatus === "awaiting") {
        changes.push({
            type: "gallooner_eligible",
            title: "Eligible for Gallooner recognition",
            message: "You reached 8 donations. Your Gallooner recognition is awaiting confirmation by the MBD Team.",
        });
    }
    return changes;
};

const titleCase = (value) =>
    String(value || "")
        .trim()
        .toLowerCase()
        .replace(/(^|[\s-])\S/g, (c) => c.toUpperCase());

// Fills staff message templates per recipient. Supports the placeholder
// spellings used by the web invitation, reminder and event-update modals.
const fillTemplate = (template, values) =>
    String(template).replace(/\{(\w+)\}/g, (match, key) => {
        const canonical = key.replace(/_(\w)/g, (_, c) => c.toUpperCase());
        return values[canonical] ?? match;
    });

// "MARIA SANTOS" -> "Maria S." (leaderboards never show full names).
const displayNameOf = (profile = {}) => {
    const first = titleCase(profile.firstName);
    const lastInitial = String(profile.lastName || "").trim().charAt(0);
    return [first, lastInitial && `${lastInitial.toUpperCase()}.`]
        .filter(Boolean)
        .join(" ") || "Donor";
};

module.exports = {
    XP,
    LEVEL_STARTS,
    GALLOONER_DONATIONS,
    BADGE_TIERS,
    toDay,
    levelInfo,
    buildRewards,
    scoreFor,
    rankRows,
    quizPassed,
    rewardChanges,
    titleCase,
    fillTemplate,
    displayNameOf,
};
