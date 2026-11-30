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

const {
    importDonorsController,
    importDonationsController,
    undoDonorImportController,
    listDonorImportsController,
} = require("../controllers/donorImportController");

router.post(
    "/manual",
    firebaseAuth,
    adminAuth,
    createManualApplication
);

// Spreadsheet import of staff-added donors (up to 100 rows per request), and
// undo of one whole import.
router.post(
    "/import",
    firebaseAuth,
    adminAuth,
    importDonorsController
);

// Past donation history for existing donors (up to 100 rows per request).
router.post(
    "/import-donations",
    firebaseAuth,
    adminAuth,
    importDonationsController
);

router.post(
    "/import/undo",
    firebaseAuth,
    adminAuth,
    undoDonorImportController
);

// Past imports, newest first (before "/:uid" so "imports" is not read as a uid).
router.get(
    "/imports",
    firebaseAuth,
    adminAuth,
    listDonorImportsController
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