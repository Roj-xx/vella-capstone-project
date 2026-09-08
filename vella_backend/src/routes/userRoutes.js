const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    createProfile,
    getProfile,
    updateProfile,
    updateProfileByAdmin,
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

router.put(
    "/:uid",
    firebaseAuth,
    adminAuth,
    updateProfileByAdmin
);

module.exports = router;