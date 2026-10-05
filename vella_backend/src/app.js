const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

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
const migrationRoutes = require("./routes/migrationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const systemAdminRoutes = require("./routes/systemAdminRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");

const API_VERSION = "/api/v1";

app.use(`${API_VERSION}/system-admin`, systemAdminRoutes);
app.use(`${API_VERSION}/users`, userRoutes);
app.use(`${API_VERSION}/auth`, authRoutes);
app.use(`${API_VERSION}/donors`, donorRoutes);
app.use(`${API_VERSION}/donor-applications`, donorApplicationRoutes);
app.use(`${API_VERSION}/donation-drives`, donationDriveRoutes);
app.use(`${API_VERSION}/donation-drives`, driveParticipantRoutes);
app.use(`${API_VERSION}/blood-requests`, bloodRequestRoutes);
app.use(`${API_VERSION}/blood-requests`, requestParticipantRoutes);
app.use(`${API_VERSION}`, imageRoutes);
app.use(`${API_VERSION}`, donationHistoryRoutes);
app.use(`${API_VERSION}`, statsRoutes);
app.use(`${API_VERSION}/migrate`, migrationRoutes);
app.use(`${API_VERSION}/notifications`, notificationRoutes);
app.use(`${API_VERSION}/analytics`, analyticsRoutes);
app.use(`${API_VERSION}/feedback`, feedbackRoutes);

// JSON error handler para sa mga error na hindi nahagis ng controller/junction
// (hal. Multer file-size / file-type reject, body-parser). Kung wala ito,
// nagre-return ang Express ng HTML error page na ikinakabreak ng clients na
// nag-e-expect ng JSON (pero ang ibang pino-process pa rin, e.g. `MulterError`).
app.use((err, req, res, next) => {
    const statusCode = err.status || err.statusCode || 500;
    const message =
        err.message ||
        (err.code === "LIMIT_FILE_SIZE"
            ? "File is too large."
            : "Something went wrong.");

    return res.status(statusCode).json({
        success: false,
        message,
        errors: null,
    });
});

module.exports = app;