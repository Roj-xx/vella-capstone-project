const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");

const {
    createProfile,
    getProfile,
    updateProfile,
    finishApplication,
} = require("../controllers/userController");

router.post(
    "/finish-application",
    firebaseAuth,
    finishApplication
);

router.post(
    "/profile",
    firebaseAuth,
    createProfile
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