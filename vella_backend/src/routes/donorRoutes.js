const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");

const {
    submitProfile,
    getProfile,
    updateProfile,
} = require("../controllers/donorController");

router.post(
    "/",
    firebaseAuth,
    submitProfile
);

router.get(
    "/profile",
    firebaseAuth,
    getProfile
);

router.put(
    "/profile",
    firebaseAuth,
    updateProfile
);

module.exports = router;