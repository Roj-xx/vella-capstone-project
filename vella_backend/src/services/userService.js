const { db, FieldValue } = require("../config/firebase");
const {
    USER_ROLE,
    ACCOUNT_STATUS,
    DONOR_STATUS,
    REGISTRATION_TYPES,
} = require("../constants/enums");
const {
    buildFullName,
    decorateProfile,
    normalizeNameParts,
} = require("../helpers/nameHelpers");

const buildProfileFromParts = (profile) => {
    const nameParts = {
        firstName: profile?.firstName,
        lastName: profile?.lastName,
        middleName: profile?.middleName,
        nameSuffix: profile?.nameSuffix,
    };
    return nameParts;
};

const createUserProfile = async (uid, email, profile) => {
    profile = normalizeNameParts(profile);

    const userRef = db.collection("users").doc(uid);

    const userDoc = await userRef.get();

    if (userDoc.exists) {
        throw new Error("User profile already exists.");
    }

    await userRef.set({
        email,
        role: USER_ROLE.USER,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
        donorStatus: DONOR_STATUS.INCOMPLETE,
        registrationType: REGISTRATION_TYPES.APP,
        createdAt: FieldValue.serverTimestamp(),
        lastLogin: FieldValue.serverTimestamp(),
        profile: {
            firstName: profile?.firstName,
            lastName: profile?.lastName,
            middleName: profile?.middleName,
            nameSuffix: profile?.nameSuffix || "",
            dateOfBirth: profile?.dateOfBirth,
            gender: profile?.gender,
            mobileNumber: profile?.mobileNumber,
            region: profile?.region,
            province: profile?.province,
            municipality: profile?.municipality,
            barangay: profile?.barangay,
            profileImage: "",
            points: 0,
        },
    });

    // NOTE: Walang "incomplete application" notification dito. Ang notice na
    // iyon ay naka-angkla sa "/users/finish-application" (tinatawag ng mobile
    // registration kapag na-Skip ang donor info). Katwiran: sa normal na
    // registration kung may donor info na isinubmit, PENDING notification lang
    // dapat — hindi pwedeng maunahan ito ng incomplete notice.

    const createdUser = await userRef.get();

    return {
        uid: createdUser.id,
        ...createdUser.data(),
    };
};

const getUserProfile = async (uid) => {
    const userRef = db.collection("users").doc(uid);

    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("User profile not found.");
    }

    const data = userDoc.data();
    return {
        uid: userDoc.id,
        ...data,
        profile: decorateProfile(data.profile),
    };
};

const updateUserProfile = async (uid, profile) => {
    const userRef = db.collection("users").doc(uid);

    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("User profile not found.");
    }

    const currentProfile = userDoc.data().profile;

    const allowedFields = [
        "firstName",
        "lastName",
        "middleName",
        "nameSuffix",
        "dateOfBirth",
        "gender",
        "mobileNumber",
        "region",
        "province",
        "municipality",
        "barangay",
        "profileImage",
    ];

    const updatedProfile = { ...currentProfile };

    allowedFields.forEach((field) => {
        if (profile[field] !== undefined) {
            updatedProfile[field] = profile[field];
        }
    });

    await userRef.update({
        profile: normalizeNameParts(updatedProfile),
    });

    const updatedUser = await userRef.get();

    const data = updatedUser.data();
    return {
        uid: updatedUser.id,
        ...data,
        profile: decorateProfile(data.profile),
    };
};

const updateUserByAdmin = async (uid, profile) => {
    const userRef = db.collection("users").doc(uid);

    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("User profile not found.");
    }

    const user = userDoc.data();
    const currentProfile = user.profile;

    const allowedProfileFields = [
        "firstName",
        "lastName",
        "middleName",
        "nameSuffix",
        "dateOfBirth",
        "gender",
        "mobileNumber",
        "region",
        "province",
        "municipality",
        "barangay",
        "profileImage",
    ];

    const updatedProfile = {
        ...currentProfile,
    };

    allowedProfileFields.forEach((field) => {
        if (profile[field] !== undefined) {
            updatedProfile[field] = profile[field];
        }
    });

    const updateData = {
        profile: normalizeNameParts(updatedProfile),
    };

    if (profile.accountStatus !== undefined) {
        updateData.accountStatus = profile.accountStatus;
    }

    await userRef.update(updateData);

    const updatedUser = await userRef.get();

    const data = updatedUser.data();
    return {
        uid: updatedUser.id,
        ...data,
        profile: decorateProfile(data.profile),
    };
};

module.exports = {
    createUserProfile,
    getUserProfile,
    updateUserProfile,
    updateUserByAdmin,
};