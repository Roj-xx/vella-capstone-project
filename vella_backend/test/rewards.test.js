const test = require("node:test");
const assert = require("node:assert/strict");

const {
    levelInfo,
    buildRewards,
    scoreFor,
    rankRows,
    quizPassed,
    displayNameOf,
    toDay,
} = require("../src/helpers/rewardRules");

const donations = (n, verified = true) =>
    Array.from({ length: n }, (_, i) => ({
        id: `d${i}`,
        date: `2026-0${(i % 9) + 1}-10`,
        verified,
    }));

test("levels follow 0 / 100 / 250 / 500 / 1000 XP", () => {
    assert.equal(levelInfo(0).level, 1);
    assert.equal(levelInfo(99).level, 1);
    assert.equal(levelInfo(100).level, 2);
    assert.equal(levelInfo(249).xpToNextLevel, 1);
    assert.equal(levelInfo(500).level, 4);
    assert.deepEqual(levelInfo(1020), {
        level: 5, levelStartXp: 1000, nextLevelXp: null, xpToNextLevel: 0,
    });
});

test("only verified activity earns XP; pending is listed separately", () => {
    const rewards = buildRewards({
        donations: [...donations(2), { id: "p1", date: "2026-11-01", verified: false }],
        referrals: [{ id: "r1", date: "2026-05-01", verified: true }, { id: "r2", date: null, verified: false }],
        quizzes: [{ id: "lesson-components", date: "2026-06-01" }],
    });
    assert.equal(rewards.totalXp, 2 * 100 + 25 + 10);
    assert.equal(rewards.verifiedDonations, 2);
    assert.equal(rewards.successfulReferrals, 1);
    assert.equal(rewards.history.filter((h) => h.status === "pending").length, 2);
});

test("Gallooner: in progress, awaiting at 8, verified only after staff", () => {
    assert.equal(buildRewards({ donations: donations(7) }).galloonerStatus, "in_progress");
    assert.equal(buildRewards({ donations: donations(8) }).galloonerStatus, "awaiting");
    assert.equal(
        buildRewards({ donations: donations(8), gallooner: { verifiedAt: "2026-11-27" } }).galloonerStatus,
        "verified"
    );
    // Quiz/referral XP never counts toward the 8 donations.
    const xpOnly = buildRewards({
        quizzes: Array.from({ length: 80 }, (_, i) => ({ id: `q${i}`, date: "2026-01-01" })),
    });
    assert.equal(xpOnly.galloonerStatus, "in_progress");
});

test("badge tiers unlock on the Nth verified item and keep lower tiers", () => {
    const rewards = buildRewards({ donations: donations(5) });
    const donationBadges = rewards.badges.filter((b) => b.category === "donations");
    assert.deepEqual(donationBadges.map((b) => Boolean(b.unlockedAt)), [true, true, false]);
    assert.equal(donationBadges[0].unlockedAt, "2026-03-10");
    assert.equal(donationBadges[2].progress, 5);
});

test("monthly score counts only that month; all-time counts everything", () => {
    const rewards = buildRewards({
        donations: [{ id: "a", date: "2026-11-02", verified: true }, { id: "b", date: "2026-10-02", verified: true }],
        quizzes: [{ id: "q", date: "2026-11-05" }],
    });
    assert.equal(scoreFor(rewards, "overallXp", "monthly", "2026-11"), 110);
    assert.equal(scoreFor(rewards, "overallXp", "allTime", "2026-11"), 210);
    assert.equal(scoreFor(rewards, "bloodDonations", "allTime"), 2);
    assert.equal(scoreFor(rewards, "learning", "allTime"), 1);
});

test("ties share a rank", () => {
    const ranked = rankRows([
        { displayName: "B", score: 5 },
        { displayName: "A", score: 9 },
        { displayName: "C", score: 5 },
        { displayName: "D", score: 1 },
    ]);
    assert.deepEqual(ranked.map((r) => [r.displayName, r.rank]), [["A", 1], ["B", 2], ["C", 2], ["D", 4]]);
});

test("quiz pass needs 80% and valid integers", () => {
    assert.equal(quizPassed(8, 10), true);
    assert.equal(quizPassed(7, 10), false);
    assert.equal(quizPassed(3, 3), true);
    assert.equal(quizPassed(11, 10), false);
    assert.equal(quizPassed("8", 10), false);
    assert.equal(quizPassed(0, 0), false);
});

test("display names hide surnames; dates normalize", () => {
    assert.equal(displayNameOf({ firstName: "MARIA JOY", lastName: "SANTOS" }), "Maria Joy S.");
    assert.equal(displayNameOf({}), "Donor");
    assert.equal(toDay("3/5/2026"), "2026-03-05");
    assert.equal(toDay(new Date("2026-11-26T20:00:00Z")), "2026-11-27");
});

test("message templates fill per recipient in all modal spellings", () => {
    const { fillTemplate } = require("../src/helpers/rewardRules");
    const values = { firstName: "Ana", eventTitle: "Recognition", venue: "MPH", rsvpDeadline: "2027-01-10" };
    assert.equal(fillTemplate("Hi {first_name}, {event_title} at {venue}", values), "Hi Ana, Recognition at MPH");
    assert.equal(fillTemplate("Hi {firstName} by {rsvpDeadline}", values), "Hi Ana by 2027-01-10");
    assert.equal(fillTemplate("Keep {unknown}", values), "Keep {unknown}");
});

test("reward notifications describe only what changed", () => {
    const { buildRewards, rewardChanges } = require("../src/helpers/rewardRules");
    const donations = (n) => Array.from({ length: n }, (_, i) => ({ id: `d${i}`, date: `2026-01-1${i % 9}`, verified: true }));
    const before = buildRewards({ donations: donations(2) });
    const after = buildRewards({ donations: donations(3) });
    const types = rewardChanges(before, after).map((c) => c.type);
    assert.deepEqual(types.sort(), ["badge_unlocked", "donation_recorded", "level_up"]);
    assert.deepEqual(rewardChanges(after, after), []);
    assert.deepEqual(rewardChanges(undefined, after), []);
    assert.ok(rewardChanges(buildRewards({ donations: donations(7) }), buildRewards({ donations: donations(8) }))
        .some((c) => c.type === "gallooner_eligible"));
});

test("staff alerts: low blood types and low turnout windows", () => {
    const { lowBloodTypes, isLowTurnout } = require("../src/helpers/alertRules");
    const units = { "A+": 5, "O+": 4, "B+": 11 };
    assert.deepEqual(lowBloodTypes(units), ["A-", "B-", "AB+", "AB-", "O+", "O-"]);
    const drive = { driveDate: "2026-11-29", targetDonors: 40, registeredCount: 10 };
    assert.equal(isLowTurnout(drive, "2026-11-27"), true);
    assert.equal(isLowTurnout({ ...drive, registeredCount: 20 }, "2026-11-27"), false);
    assert.equal(isLowTurnout(drive, "2026-11-20"), false); // more than 3 days away
    assert.equal(isLowTurnout(drive, "2026-11-30"), false); // already past
});

test("access log covers changes and donor-data reads, not polling", () => {
    const { shouldLog } = require("../src/middleware/auditLog");
    assert.equal(shouldLog("PATCH", "/api/v1/donation-drives/d1/participants/u1/donation"), true);
    assert.equal(shouldLog("GET", "/api/v1/donor-applications/u1"), true);
    assert.equal(shouldLog("GET", "/api/v1/donation-drives/d1/participants"), true);
    assert.equal(shouldLog("GET", "/api/v1/rewards/donors"), true);
    assert.equal(shouldLog("GET", "/api/v1/notifications"), false);
    assert.equal(shouldLog("GET", "/api/v1/donation-drives"), false);
    assert.equal(shouldLog("OPTIONS", "/api/v1/donors/profile"), false);
});

test("eligibility reminders: due on the date and for 7 days after", () => {
    const { eligibilityReminderDue } = require("../src/helpers/alertRules");
    assert.equal(eligibilityReminderDue("2026-08-27", "2026-11-26"), null); // not yet
    assert.equal(eligibilityReminderDue("2026-08-27", "2026-11-27"), "2026-11-27");
    assert.equal(eligibilityReminderDue("8/27/2026", "2026-12-04"), "2026-11-27");
    assert.equal(eligibilityReminderDue("2026-08-27", "2026-12-05"), null); // too old
    assert.equal(eligibilityReminderDue(null, "2026-11-27"), null);
});

test("donation thank-you: due 1 to 3 days after the donation", () => {
    const { donationThanksDue } = require("../src/helpers/alertRules");
    assert.equal(donationThanksDue("2026-11-28", "2026-11-28"), false); // same day
    assert.equal(donationThanksDue("2026-11-28", "2026-11-29"), true);
    assert.equal(donationThanksDue("11/28/2026", "2026-12-01"), true);
    assert.equal(donationThanksDue("2026-11-28", "2026-12-02"), false); // too old
    assert.equal(donationThanksDue(null, "2026-11-29"), false);
});

test("notification settings mute only optional categories", () => {
    const { isMuted, withDefaults, categoryOf } = require("../src/helpers/notificationPrefs");
    const off = { drives: false, requests: false, rewards: false, learn: false, reminders: false };
    assert.equal(isMuted(off, "drive_created"), true);
    assert.equal(isMuted(off, "level_up"), true);
    assert.equal(isMuted(off, "donation_thank_you"), true);
    assert.equal(isMuted(off, "learn_content_published"), true);
    assert.equal(isMuted(off, "eligibility_reminder"), true);
    assert.equal(isMuted(off, "request_created", { urgent: false }), true);
    assert.equal(isMuted(off, "request_created", { urgent: true }), false); // urgent always
    assert.equal(isMuted(off, "application_approved"), false); // never optional
    assert.equal(isMuted(off, "recognition_invitation"), false);
    assert.equal(isMuted(undefined, "drive_created"), false); // default on
    assert.equal(categoryOf("announcement"), null);
    assert.deepEqual(withDefaults({ learn: false }), { drives: true, requests: true, rewards: true, learn: false, reminders: true });
});
