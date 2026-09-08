const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const systemAdminAuth = require("../middleware/systemAdminAuth");

const {
    getNotificationsHandler,
    markReadHandler,
    markAllReadHandler,
    deleteNotificationHandler,
    setTokenHandler,
    broadcastHandler,
} = require("../controllers/notificationController");

router.post(
    "/broadcast",
    firebaseAuth,
    systemAdminAuth,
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