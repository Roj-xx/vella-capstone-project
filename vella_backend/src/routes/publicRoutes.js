// Public, read-only figures for the website (no login). Counts only, never
// personal data. Cached so page views don't add database reads.

const express = require("express");
const { db } = require("../config/firebase");
const { USER_ROLE, DONOR_STATUS } = require("../constants/enums");
const { successResponse, errorResponse } = require("../helpers/response");

const router = express.Router();

const CACHE_MS = 5 * 60 * 1000;
let cache = { at: 0, data: null };

router.get("/stats", async (req, res) => {
    try {
        if (!cache.data || Date.now() - cache.at > CACHE_MS) {
            const donors = db.collection("users").where("role", "==", USER_ROLE.USER);
            const [registered, verified] = await Promise.all([
                donors.count().get(),
                donors.where("donorStatus", "==", DONOR_STATUS.VERIFIED).count().get(),
            ]);
            cache = {
                at: Date.now(),
                data: {
                    registeredUsers: registered.data().count,
                    verifiedDonors: verified.data().count,
                },
            };
        }
        return successResponse(res, 200, "Platform statistics retrieved.", cache.data);
    } catch (error) {
        console.error(error);
        return errorResponse(res, 500, "Something went wrong.");
    }
});

module.exports = router;
