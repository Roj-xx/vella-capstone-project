const {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    setDeviceToken,
    notifyAllMobileUsers,
} = require("../services/notificationService");
const { checkStaffAlertsSafe } = require("../services/staffAlerts");
const { USER_ROLE } = require("../constants/enums");

const {
    successResponse,
    errorResponse,
} = require("../helpers/response");

const handleError = (res, error) => {
    const statusCode = Number.isInteger(error.statusCode)
        ? error.statusCode
        : 400;

    return errorResponse(res, statusCode, error.message);
};

const getNotificationsHandler = async (req, res) => {
    try {
        const { uid } = req.user;

        // Staff polling doubles as the trigger for low collection/turnout alerts.
        if (req.account?.role === USER_ROLE.SYSTEM_USER) checkStaffAlertsSafe();

        const limit = Number.parseInt(req.query.limit, 10);

        const result = await getNotifications(uid, {
            limit:
                Number.isNaN(limit) || limit <= 0
                    ? 50
                    : Math.min(limit, 100),
            before: req.query.before,
        });

        return successResponse(
            res,
            200,
            "Notifications retrieved successfully.",
            result
        );
    } catch (error) {
        return handleError(res, error);
    }
};

const markReadHandler = async (req, res) => {
    try {
        const { uid } = req.user;

        await markNotificationRead(uid, req.params.id);

        return successResponse(
            res,
            200,
            "Notification marked as read."
        );
    } catch (error) {
        return handleError(res, error);
    }
};

const markAllReadHandler = async (req, res) => {
    try {
        const { uid } = req.user;

        await markAllNotificationsRead(uid);

        return successResponse(
            res,
            200,
            "All notifications marked as read."
        );
    } catch (error) {
        return handleError(res, error);
    }
};

const setTokenHandler = async (req, res) => {
    try {
        const { uid } = req.user;

        await setDeviceToken(uid, req.body.token, {
            remove: Boolean(req.body.remove),
        });

        return successResponse(
            res,
            200,
            "Notifications token updated successfully."
        );
    } catch (error) {
        return handleError(res, error);
    }
};

const BROADCAST_TITLE_MAX = 100;
const BROADCAST_MESSAGE_MAX = 500;

const broadcastHandler = async (req, res) => {
    try {
        const { title, message, url } = req.body;

        if (typeof title === "string" && title.trim().length > BROADCAST_TITLE_MAX) {
            return errorResponse(res, 400, `Title must be at most ${BROADCAST_TITLE_MAX} characters.`);
        }

        if (typeof message === "string" && message.trim().length > BROADCAST_MESSAGE_MAX) {
            return errorResponse(res, 400, `Message must be at most ${BROADCAST_MESSAGE_MAX} characters.`);
        }

        if (!title || !title.trim()) {
            return errorResponse(
                res,
                400,
                "Notification title is required."
            );
        }

        if (!message || !message.trim()) {
            return errorResponse(
                res,
                400,
                "Notification message is required."
            );
        }

        if (
            typeof url === "string" &&
            url.trim() &&
            !/^https:\/\/\S+$/i.test(url.trim())
        ) {
            return errorResponse(
                res,
                400,
                "Link must be a valid https:// URL."
            );
        }

        await notifyAllMobileUsers({
            type: "announcement",
            title: title.trim(),
            message: message.trim(),
            refs: {
                url:
                    typeof url === "string" && url.trim()
                        ? url.trim()
                        : "",
            },
        });

        return successResponse(
            res,
            201,
            "Notification sent to all mobile users successfully."
        );
    } catch (error) {
        return handleError(res, error);
    }
};

const deleteNotificationHandler = async (req, res) => {
    try {
        const { uid } = req.user;

        await deleteNotification(uid, req.params.id);

        return successResponse(
            res,
            200,
            "Notification deleted successfully."
        );
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    getNotificationsHandler,
    markReadHandler,
    markAllReadHandler,
    deleteNotificationHandler,
    setTokenHandler,
    broadcastHandler,
};