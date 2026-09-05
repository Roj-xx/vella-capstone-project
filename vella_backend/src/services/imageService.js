const { db } = require("../config/firebase");

const {
    uploadImage,
} = require("../helpers/cloudinaryUpload");

const {
    CLOUDINARY_FOLDERS,
} = require("../constants/cloudinaryFolders");

const uploadProfileImage = async (
    uid,
    file
) => {
    const result =
        await uploadImage(
            file.buffer,
            CLOUDINARY_FOLDERS.PROFILE_IMAGES,
            uid
        );

    const userRef =
        db.collection("users").doc(uid);

    const userDoc =
        await userRef.get();

    if (!userDoc.exists) {
        throw new Error(
            "User not found."
        );
    }

    await userRef.update({
        "profile.profileImage":
            result.secure_url,
    });

    const updated =
        await userRef.get();

    return {
        uid: updated.id,
        ...updated.data(),
    };
};

const uploadDriveBanner = async (
    driveId,
    file
) => {
    const result =
        await uploadImage(
            file.buffer,
            CLOUDINARY_FOLDERS.DRIVE_BANNERS,
            driveId
        );

    const driveRef =
        db.collection("donationDrives")
        .doc(driveId);

    const driveDoc =
        await driveRef.get();

    if (!driveDoc.exists) {
        throw new Error(
            "Donation drive not found."
        );
    }

    await driveRef.update({
        bannerImage:
            result.secure_url,
    });

    const updated =
        await driveRef.get();

    return {
        driveId: updated.id,
        ...updated.data(),
    };
};

module.exports = {
    uploadProfileImage,
    uploadDriveBanner,
};