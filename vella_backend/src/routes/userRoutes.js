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

// Mobile Settings (the signed-in user's own data only).
const settings = require("../services/settingsService");
const { successResponse, errorResponse } = require("../helpers/response");

const handle = (message, run) => async (req, res) => {
    try {
        return successResponse(res, 200, message, await run(req));
    } catch (error) {
        if (error.status) return errorResponse(res, error.status, error.message);
        console.error(error);
        return errorResponse(res, 500, "Something went wrong.");
    }
};

router.get("/me/settings", firebaseAuth, handle("Settings retrieved.", (req) =>
    settings.getSettings(req.user.uid)));
router.put("/me/settings/notifications", firebaseAuth, handle("Notification settings saved.", (req) =>
    settings.updateNotificationPrefs(req.user.uid, req.body)));
router.post("/me/deletion-request", firebaseAuth, handle("Deletion request sent.", (req) =>
    settings.requestDeletion(req.user.uid, req.body?.reason)));
router.delete("/me/deletion-request", firebaseAuth, handle("Deletion request cancelled.", (req) =>
    settings.cancelDeletion(req.user.uid)));

module.exports = router;