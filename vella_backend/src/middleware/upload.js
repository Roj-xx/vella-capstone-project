const multer = require("multer");

const storage = multer.memoryStorage();

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024,
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/jpg",
            "image/pjpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            const error = new Error(
                "Only JPEG, PNG, and WebP images are allowed."
            );
            error.status = 400;
            return cb(error);
        }

        cb(null, true);
    },
});

module.exports = upload;