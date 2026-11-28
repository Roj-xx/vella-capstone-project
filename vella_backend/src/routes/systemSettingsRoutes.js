const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");
const { getSettings, putSettings } = require("../controllers/systemSettingsController");

router.get("/", firebaseAuth, adminAuth, getSettings);
router.put("/", firebaseAuth, adminAuth, putSettings);

module.exports = router;
