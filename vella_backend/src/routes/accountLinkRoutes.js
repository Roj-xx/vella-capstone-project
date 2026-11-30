const express = require("express");

const router = express.Router();

const rateLimit = require("../middleware/rateLimit");

const {
    checkManualMatch,
    sendOtpHandler,
    linkManualAccountHandler,
    getDuplicateEmailHandler,
    linkGoogleAccountHandler,
    linkGoogleLoginHandler,
} = require("../controllers/accountLinkController");

// Claiming a record needs a texted code: limit texts and code guesses per IP.
const otpSendLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 5 });
const linkLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 10 });

router.post(
    "/check",
    checkManualMatch
);

// Texts a verification code to the matched staff-made record's mobile number.
router.post(
    "/send-otp",
    otpSendLimit,
    sendOtpHandler
);

router.post(
    "/link",
    linkLimit,
    linkManualAccountHandler
);

// Ikinokonekta ang Google-signed-in registrant sa isang tumugmang MANUAL
// record (sign-up flow). Nagbabalik ng custom token para sa ML-... uid.
router.post(
    "/google-link",
    linkLimit,
    linkGoogleAccountHandler
);

// Seamless na ini-uugnay ang Google login sa umiiral nang email+password
// account na may parehong email (login flow).
router.post(
    "/google-link-login",
    linkGoogleLoginHandler
);

// Kunin ang email ng umiiral nang APP (duplicate) account para sa
// DonorRecordDuplicateScreen.
router.post(
    "/duplicate-email",
    getDuplicateEmailHandler
);

module.exports = router;
