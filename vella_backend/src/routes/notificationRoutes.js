const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");

const {
    getNotificationsHandler,
    markReadHandler,
    markAllReadHandler,
    deleteNotificationHandler,
    setTokenHandler,
} = require("../controllers/notificationController");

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