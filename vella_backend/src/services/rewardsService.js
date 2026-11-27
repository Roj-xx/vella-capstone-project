const crypto = require("crypto");

const { db, FieldValue } = require("../config/firebase");
const { batchFetchDocs, batchWhereIn } = require("../helpers/firestoreBatch");
const { buildFullName } = require("../helpers/nameHelpers");
const { USER_ROLE } = require("../constants/enums");
const {
    toDay,
    buildRewards,
    scoreFor,
    rankRows,
    quizPassed,
    displayNameOf,
    titleCase,
    GALLOONER_DONATIONS,
} = require("../helpers/rewardRules");
const { notifyUser } = require("./notificationService");

// shortcut: fixed list of the quizzes the mobile app ships today; switch to the
// published Learn quiz records once Learn content is stored in the backend.
const QUIZ_IDS = new Set([
    "blood-basics",
    "lesson-blood-types",
    "lesson-components",
    "lesson-donation-journey",
    "lesson-donation-safety",
    "lesson-donor-preparation",
    "lesson-why-donations",
]);

const CATEGORIES = ["overallXp", "bloodDonations", "referrals", "learning"];
const PERIODS = ["monthly", "allTime"];

const httpError = (status, message) =>
    Object.assign(new Error(message), { status });

const currentMonth = () =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }).slice(0, 7);

// A donation counts once staff mark the blood as collected (a donation
// record exists), per the team's rule (2026-11-27). Records later marked
// "deferred" never count.
const isCompletedDonation = (record) => record.bloodStatus !== "deferred";

const donationItems = (records) =>
    records.filter(isCompletedDonation).map((r) => ({
        id: r.id,
        date: toDay(r.donationDate),
        verified: true,
    }));

const recordsOf = (snapshotDocs) =>
    snapshotDocs.map((doc) => ({ id: doc.id, ...doc.data() }));

const computeRewards = async (uid, userData) => {
    const [donationSnap, quizSnap, referredSnap] = await Promise.all([
        db.collection("donationRecords").where("donorUid", "==", uid).get(),
        db.collection("quizPasses").where("uid", "==", uid).get(),
        db.collection("users").where("referredBy", "==", uid).get(),
    ]);

    const referredUids = referredSnap.docs.map((doc) => doc.id);
    const referredRecords = recordsOf(
        await batchWhereIn("donationRecords", "donorUid", referredUids)
    );
    const referrals = referredUids.map((referredUid) => {
        const firstVerified = donationItems(
            referredRecords.filter((r) => r.donorUid === referredUid)
        )
            .filter((d) => d.verified)
            .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
        return {
            id: referredUid,
            date: firstVerified?.date ?? null,
            verified: Boolean(firstVerified),
        };
    });

    return buildRewards({
        donations: donationItems(recordsOf(donationSnap.docs)),
        referrals,
        quizzes: quizSnap.docs.map((doc) => ({
            id: doc.data().quizId,
            date: toDay(doc.data().passedAt),
        })),
        gallooner: userData?.gallooner ?? null,
    });
};

// Recomputes a donor's rewards from source records and caches them on the
// user doc (used by leaderboards and the staff table). Also refreshes the
// donor who referred them, since their referral may have just qualified.
const refreshDonorRewards = async (uid, { includeReferrer = true } = {}) => {
    if (!uid) return null;
    const userRef = db.collection("users").doc(uid);
    const userDoc = await userRef.get();
    if (!userDoc.exists) return null;

    const user = userDoc.data();
    const rewards = await computeRewards(uid, user);
    const previousStatus = user.rewards?.galloonerStatus;

    await userRef.update({
        rewards,
        rewardsUpdatedAt: FieldValue.serverTimestamp(),
    });

    if (previousStatus !== "awaiting" && rewards.galloonerStatus === "awaiting") {
        void notifyUser(uid, {
            type: "gallooner_eligible",
            title: "Eligible for Gallooner recognition",
            message:
                "You reached 8 verified donations. Your Gallooner recognition is awaiting confirmation by the MBD Team.",
            refs: {},
        }).catch(() => {});
    }

    if (includeReferrer && user.referredBy) {
        await refreshDonorRewards(user.referredBy, { includeReferrer: false });
    }

    return { user, rewards };
};

// Fire-and-forget wrapper for hooks: a rewards failure must never undo or
// fail the donation update that triggered it.
const refreshDonorRewardsSafe = (uid) =>
    refreshDonorRewards(uid).catch((error) =>
        console.error("rewards refresh failed", uid, error)
    );

const generateReferralCode = async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
        const code = `VL-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        const taken = await db
            .collection("users")
            .where("referralCode", "==", code)
            .limit(1)
            .get();
        if (taken.empty) return code;
    }
    throw new Error("Could not generate a referral code.");
};

const REFERRAL_CODE = /^VL-[0-9A-F]{6}$/;

// Returns the uid that owns a referral code, or null. Never the donor's own.
const findReferrerUid = async (code, selfUid = null) => {
    const normalized = String(code || "").trim().toUpperCase();
    if (!REFERRAL_CODE.test(normalized)) return null;
    const snapshot = await db
        .collection("users")
        .where("referralCode", "==", normalized)
        .limit(1)
        .get();
    const uid = snapshot.docs[0]?.id ?? null;
    return uid && uid !== selfUid ? uid : null;
};

const getMyRewards = async (uid) => {
    const result = await refreshDonorRewards(uid);
    if (!result) throw httpError(404, "User profile not found.");

    let referralCode = result.user.referralCode;
    if (!referralCode) {
        referralCode = await generateReferralCode();
        await db.collection("users").doc(uid).update({ referralCode });
    }

    return {
        ...result.rewards,
        donations: await getVerifiedDonations(uid),
        displayName: displayNameOf(result.user.profile),
        referralCode,
        leaderboardOptIn: result.user.leaderboardOptIn === true,
    };
};

const setLeaderboardOptIn = async (uid, optIn) => {
    if (typeof optIn !== "boolean") {
        throw httpError(400, "optIn must be true or false.");
    }
    await db.collection("users").doc(uid).update({ leaderboardOptIn: optIn });
    return { leaderboardOptIn: optIn };
};

const loadDonorDocs = async () => {
    // shortcut: reads every donor doc per call; fine for one province's donor
    // count, add a cached leaderboard doc if donors reach the tens of thousands.
    const snapshot = await db
        .collection("users")
        .where("role", "==", USER_ROLE.USER)
        .get();
    return snapshot.docs.map((doc) => ({ uid: doc.id, ...doc.data() }));
};

const hasActivity = (donor) => (donor.rewards?.history || []).length > 0;

const getLeaderboard = async (viewerUid, category, period) => {
    if (!CATEGORIES.includes(category)) throw httpError(400, "Invalid category.");
    if (!PERIODS.includes(period)) throw httpError(400, "Invalid period.");
    // Blood donations are ranked all-time only, so rankings never suggest
    // donating more often than medically allowed.
    const effectivePeriod = category === "bloodDonations" ? "allTime" : period;
    const month = currentMonth();

    const donors = (await loadDonorDocs()).filter(hasActivity);
    const ranked = rankRows(
        donors
            .filter((d) => d.leaderboardOptIn === true)
            .map((d) => ({
                uid: d.uid,
                displayName: displayNameOf(d.profile),
                level: d.rewards.level,
                score: scoreFor(d.rewards, category, effectivePeriod, month),
            }))
            .filter((row) => row.score > 0)
    );

    const rows = ranked.map(({ uid, ...row }) => ({
        ...row,
        isCurrentUser: uid === viewerUid,
    }));

    return {
        category,
        period: effectivePeriod,
        month: effectivePeriod === "monthly" ? month : null,
        rows: rows.slice(0, 50),
        currentUser: rows.find((row) => row.isCurrentUser) ?? null,
        notOptedInCount: donors.filter((d) => d.leaderboardOptIn !== true).length,
    };
};

const staffRow = (donor, month = currentMonth()) => ({
    uid: donor.uid,
    fullName: titleCase(buildFullName(donor.profile)),
    displayName: displayNameOf(donor.profile),
    level: donor.rewards.level,
    totalXp: donor.rewards.totalXp,
    verifiedDonations: donor.rewards.verifiedDonations,
    successfulReferrals: donor.rewards.successfulReferrals,
    quizzesPassed: donor.rewards.quizzesPassed,
    monthlyXp: scoreFor(donor.rewards, "overallXp", "monthly", month),
    monthlyReferrals: scoreFor(donor.rewards, "referrals", "monthly", month),
    monthlyQuizzesPassed: scoreFor(donor.rewards, "learning", "monthly", month),
    galloonerStatus: donor.rewards.galloonerStatus,
    // Date of the 8th verified donation (the gold donation badge).
    galloonerQualifiedAt:
        (donor.rewards.badges || []).find((b) => b.category === "donations" && b.tier === "gold")
            ?.unlockedAt ?? null,
    galloonerVerifiedAt: donor.rewards.galloonerVerifiedAt,
    galloonerVerifiedBy: donor.gallooner?.verifiedByName ?? null,
    leaderboardOptIn: donor.leaderboardOptIn === true,
});

const listDonorRewards = async () =>
    (await loadDonorDocs()).filter(hasActivity).map((donor) => staffRow(donor));

// Staff detail panel: rewards only, never blood type, contact or medical data.
const getDonorRewards = async (uid) => {
    const result = await refreshDonorRewards(uid);
    if (!result) throw httpError(404, "Donor not found.");
    return {
        ...staffRow({ uid, ...result.user, rewards: result.rewards }),
        badges: result.rewards.badges,
        history: result.rewards.history,
    };
};

const getVerifiedDonations = async (uid) => {
    const snapshot = await db
        .collection("donationRecords")
        .where("donorUid", "==", uid)
        .get();
    const records = recordsOf(snapshot.docs).filter(isCompletedDonation).sort((a, b) =>
        String(toDay(a.donationDate)).localeCompare(String(toDay(b.donationDate)))
    );

    const [drives, requests, verifiers] = await Promise.all([
        batchFetchDocs("donationDrives", records.filter((r) => r.donationType === "drive").map((r) => r.referenceId)),
        batchFetchDocs("bloodRequests", records.filter((r) => r.donationType === "request").map((r) => r.referenceId)),
        batchFetchDocs("users", [...new Set(records.map((r) => r.verifiedBy).filter(Boolean))]),
    ]);

    return records.map((record, index) => {
        const event =
            (record.donationType === "drive" ? drives : requests)[record.referenceId];
        return {
            sequenceNo: index + 1,
            date: toDay(record.donationDate),
            type: record.donationType === "drive" ? "donation_drive" : "blood_request",
            title: event?.title ?? "",
            location: event?.venue ?? "",
            municipality: event?.municipality ?? "",
            verifiedBy: buildFullName(verifiers[record.verifiedBy]?.profile) || null,
        };
    });
};

// Verifies donors as Gallooners, all or nothing. A donor can be verified once.
const verifyGallooners = async (staffUid, uids) => {
    if (!Array.isArray(uids) || uids.length === 0 || uids.length > 100) {
        throw httpError(400, "Provide 1 to 100 donor ids.");
    }
    const unique = [...new Set(uids.map(String))];

    const staffDoc = await db.collection("users").doc(staffUid).get();
    const verifiedByName = buildFullName(staffDoc.data()?.profile) || "MBD Team";

    // Counts come from completed donation records, never from XP.
    const counts = await Promise.all(
        unique.map(async (uid) => {
            const snap = await db
                .collection("donationRecords")
                .where("donorUid", "==", uid)
                .get();
            return snap.docs.filter((doc) => isCompletedDonation(doc.data())).length;
        })
    );
    const short = unique.filter((_, i) => counts[i] < GALLOONER_DONATIONS);
    if (short.length) {
        throw httpError(400, "Some donors do not have 8 verified donations yet.");
    }

    await db.runTransaction(async (transaction) => {
        const refs = unique.map((uid) => db.collection("users").doc(uid));
        const docs = await Promise.all(refs.map((ref) => transaction.get(ref)));
        docs.forEach((doc) => {
            if (!doc.exists) throw httpError(404, "Donor not found.");
            if (doc.data().gallooner?.verifiedAt) {
                throw httpError(409, "A selected donor is already a verified Gallooner.");
            }
        });
        refs.forEach((ref) =>
            transaction.update(ref, {
                gallooner: {
                    verifiedAt: new Date().toISOString(),
                    verifiedBy: staffUid,
                    verifiedByName,
                },
            })
        );
    });

    await Promise.all(unique.map((uid) => refreshDonorRewardsSafe(uid)));
    unique.forEach((uid) => {
        void notifyUser(uid, {
            type: "gallooner_verified",
            title: "You are now a verified Gallooner!",
            message:
                "The MBD Team confirmed your 8 verified donations. Your Certificate of Recognition is now available in Rewards.",
            refs: {},
        }).catch(() => {});
    });

    return { verified: unique.length };
};

const recordQuizAttempt = async (uid, quizId, correct, total) => {
    if (!QUIZ_IDS.has(quizId)) throw httpError(404, "Quiz not found.");
    if (!Number.isInteger(total) || total < 1 || total > 50 || !Number.isInteger(correct) || correct < 0 || correct > total) {
        throw httpError(400, "Invalid quiz score.");
    }

    const passed = quizPassed(correct, total);
    let xpAwarded = 0;

    if (passed) {
        try {
            // create() fails if the pass already exists: XP once per quiz.
            await db.collection("quizPasses").doc(`${uid}_${quizId}`).create({
                uid,
                quizId,
                correct,
                total,
                passedAt: FieldValue.serverTimestamp(),
            });
            xpAwarded = 10;
        } catch (error) {
            if (error.code !== 6) throw error; // 6 = ALREADY_EXISTS
        }
    }

    const result = xpAwarded ? await refreshDonorRewards(uid) : null;
    return { passed, xpAwarded, totalXp: result?.rewards.totalXp ?? null };
};

// Recomputes every donor once (used to backfill donations verified before
// the rewards feature existed). Safe to re-run.
const recomputeAllRewards = async () => {
    const donors = await loadDonorDocs();
    for (const donor of donors) {
        await refreshDonorRewards(donor.uid, { includeReferrer: false });
    }
    return donors.length;
};

module.exports = {
    httpError,
    findReferrerUid,
    loadDonorDocs,
    refreshDonorRewards,
    refreshDonorRewardsSafe,
    getMyRewards,
    setLeaderboardOptIn,
    getLeaderboard,
    listDonorRewards,
    getDonorRewards,
    getVerifiedDonations,
    verifyGallooners,
    recordQuizAttempt,
    recomputeAllRewards,
};
