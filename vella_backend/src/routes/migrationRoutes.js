const express = require("express");

const router = express.Router();

const {
    checkManualMatch,
    linkManualAccountHandler,
    getDuplicateEmailHandler,
    linkGoogleAccountHandler,
    linkGoogleLoginHandler,
} = require("../controllers/migrationController");

router.post(
    "/check",
    checkManualMatch
);

router.post(
    "/link",
    linkManualAccountHandler
);

// Ikinokonekta ang Google-signed-in registrant sa isang tumugmang MANUAL
// record (sign-up flow). Nagbabalik ng custom token para sa ML-... uid.
router.post(
    "/google-link",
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
