const express = require("express");

const router = express.Router();

const { checkEmailExists, checkReferralCode } = require("../controllers/authController");

router.get("/email-exists", checkEmailExists);
router.get("/referral-code", checkReferralCode);

module.exports = router;
