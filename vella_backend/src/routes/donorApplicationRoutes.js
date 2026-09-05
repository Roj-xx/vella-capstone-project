const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const adminAuth = require("../middleware/adminAuth");

const {
    createManualApplication,
    getApplications,
    getApplication,
    updateApplication,
    verifyApplication,
    rejectApplication,
} = require("../controllers/donorApplicationController");

router.post(
    "/manual",
    firebaseAuth,
    adminAuth,
    createManualApplication
);

router.get(
    "/",
    firebaseAuth,
    adminAuth,
    getApplications
);

router.get(
    "/:uid",
    firebaseAuth,
    adminAuth,
    getApplication
);

router.put(
    "/:uid",
    firebaseAuth,
    adminAuth,
    updateApplication
);

router.patch(
    "/:uid/verify",
    firebaseAuth,
    adminAuth,
    verifyApplication
);

router.patch(
    "/:uid/reject",
    firebaseAuth,
    adminAuth,
    rejectApplication
);

module.exports = router;