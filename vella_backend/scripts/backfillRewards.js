/* eslint-disable no-console */
// Computes rewards (XP, level, badges, Gallooner status) for every donor from
// their existing verified donation records, so donations verified before the
// rewards feature existed are counted.
//
// Run manually from vella_backend/:
//   node scripts/backfillRewards.js
//
// Idempotent: rewards are always recomputed from source records.

require("dotenv").config();

const { recomputeAllRewards } = require("../src/services/rewardsService");

recomputeAllRewards()
    .then((count) => {
        console.log(`Rewards recomputed for ${count} donors.`);
        process.exit(0);
    })
    .catch((error) => {
        console.error("Backfill failed:", error);
        process.exit(1);
    });
