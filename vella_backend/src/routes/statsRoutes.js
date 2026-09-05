const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");

const {
    getMyActivityStatsController,
} = require("../controllers/statsController");

router.get(
    "/users/me/stats",
    firebaseAuth,
    getMyActivityStatsController
);

module.exports = router;
