const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const systemAdminAnyAuth = require("../middleware/systemAdminAnyAuth");
const rateLimit = require("../middleware/rateLimit");

const {
    getNotificationsHandler,
    markReadHandler,
    markAllReadHandler,
    deleteNotificationHandler,
    setTokenHandler,
    broadcastHandler,
} = require("../controllers/notificationController");

// Portal staff (system users) and system admins can notify every mobile user.
// The limit guards against accidental repeat sends.
const broadcastLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 20 });

router.post(
    "/broadcast",
    firebaseAuth,
    systemAdminAnyAuth,
    broadcastLimit,
    broadcastHandler
);

router.get(
    "/",
    firebaseAuth,
    getNotificationsHandler
);

router.patch(
    "/:id/read",
    firebaseAuth,
    markReadHandler
);

router.post(
    "/read-all",
    firebaseAuth,
    markAllReadHandler
);

router.delete(
    "/:id",
    firebaseAuth,
    deleteNotificationHandler
);

router.put(
    "/token",
    firebaseAuth,
    setTokenHandler
);

module.exports = router;