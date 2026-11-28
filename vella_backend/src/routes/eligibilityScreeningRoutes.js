const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const { get, put, remove } = require("../controllers/eligibilityScreeningController");

router.get("/:kind/:eventId", firebaseAuth, get);
router.put("/:kind/:eventId", firebaseAuth, put);
router.delete("/:kind/:eventId", firebaseAuth, remove);

module.exports = router;
