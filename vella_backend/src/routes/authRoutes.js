const express = require("express");

const router = express.Router();

const { checkEmailExists } = require("../controllers/authController");

router.get("/email-exists", checkEmailExists);

module.exports = router;
