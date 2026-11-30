const express = require("express");
const cors = require("cors");

const allowedOrigins = require("./config/corsOrigins");
const rateLimit = require("./middleware/rateLimit");

const app = express();

// Render sits behind one proxy; needed so req.ip is the real client IP.
app.set("trust proxy", 1);

// Security (F11): only these browser origins may call the API.
app.disable("x-powered-by");
app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    next();
});
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(require("./middleware/auditLog"));

// Root Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "VELLA API is running",
    });
});

// Routes
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const donorRoutes = require("./routes/donorRoutes");
const donorApplicationRoutes = require("./routes/donorApplicationRoutes");
const donationDriveRoutes = require("./routes/donationDriveRoutes");
const driveParticipantRoutes = require("./routes/driveParticipantRoutes");
const bloodRequestRoutes = require("./routes/bloodRequestRoutes");
const requestParticipantRoutes = require("./routes/requestParticipantRoutes");
const imageRoutes = require("./routes/imageRoutes");
const donationHistoryRoutes = require("./routes/donationHistoryRoutes");
const statsRoutes = require("./routes/statsRoutes");
const accountLinkRoutes = require("./routes/accountLinkRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const systemAdminRoutes = require("./routes/systemAdminRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const rewardsRoutes = require("./routes/rewardsRoutes");
const systemSettingsRoutes = require("./routes/systemSettingsRoutes");
const eligibilityScreeningRoutes = require("./routes/eligibilityScreeningRoutes");

const API_VERSION = "/api/v1";

app.use(`${API_VERSION}/system-admin`, systemAdminRoutes);
app.use(`${API_VERSION}/users`, userRoutes);
// Security (F4): limit the public, unauthenticated endpoints.
const publicLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60 });
app.use(`${API_VERSION}/auth`, publicLimiter, authRoutes);
app.use(`${API_VERSION}/public`, publicLimiter, require("./routes/publicRoutes"));
app.use(`${API_VERSION}/donors`, donorRoutes);
app.use(`${API_VERSION}/donor-applications`, donorApplicationRoutes);
app.use(`${API_VERSION}/donation-drives`, donationDriveRoutes);
app.use(`${API_VERSION}/donation-drives`, driveParticipantRoutes);
app.use(`${API_VERSION}/blood-requests`, bloodRequestRoutes);
app.use(`${API_VERSION}/blood-requests`, requestParticipantRoutes);
app.use(`${API_VERSION}`, imageRoutes);
app.use(`${API_VERSION}`, donationHistoryRoutes);
app.use(`${API_VERSION}`, statsRoutes);
app.use(`${API_VERSION}/account-link`, publicLimiter, accountLinkRoutes);

// Temporary: app versions released before the rename still call /migrate.
// Their record check, duplicate-email and Google login keep working; they can't
// send the new verification code, so linking asks them to update the app.
// Remove once donors have updated.
const legacyMigrateRoutes = express.Router();
legacyMigrateRoutes.post(["/link", "/google-link"], (req, res) =>
    res.status(400).json({
        success: false,
        message: "Please update the VELLA app to link your donor record.",
    })
);
legacyMigrateRoutes.use(accountLinkRoutes);
app.use(`${API_VERSION}/migrate`, publicLimiter, legacyMigrateRoutes);
app.use(`${API_VERSION}/notifications`, notificationRoutes);
app.use(`${API_VERSION}/analytics`, analyticsRoutes);
app.use(`${API_VERSION}/feedback`, feedbackRoutes);
app.use(`${API_VERSION}/system-settings`, systemSettingsRoutes);
app.use(`${API_VERSION}/eligibility-screenings`, eligibilityScreeningRoutes);
app.use(`${API_VERSION}`, rewardsRoutes);

// JSON error handler para sa mga error na hindi nahagis ng controller/junction
// (hal. Multer file-size / file-type reject, body-parser). Kung wala ito,
// nagre-return ang Express ng HTML error page na ikinakabreak ng clients na
// nag-e-expect ng JSON (pero ang ibang pino-process pa rin, e.g. `MulterError`).
app.use((err, req, res, next) => {
    const statusCode =
        err.status ||
        err.statusCode ||
        (err.name === "MulterError" ? 400 : 500);

    // Security (F11): never send internal error details to clients.
    if (statusCode >= 500) {
        console.error(err);
    }

    const message =
        statusCode >= 500
            ? "Something went wrong."
            : err.code === "LIMIT_FILE_SIZE"
                ? "File is too large."
                : err.message || "Invalid request.";

    return res.status(statusCode).json({
        success: false,
        message,
        errors: null,
    });
});

module.exports = app;