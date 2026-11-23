const { admin, db, FieldValue } = require("../config/firebase");
const { USER_ROLE, ACCOUNT_STATUS } = require("../constants/enums");
const { getPasswordError } = require("../helpers/passwordPolicy");
const { getTextFieldError } = require("../helpers/fieldChecks");
const {
    buildFullName,
    hasNameParts,
    decorateProfile,
    normalizeNameParts,
} = require("../helpers/nameHelpers");

const withDecoratedProfile = (user) => ({
    ...user,
    profile: decorateProfile(user.profile),
});

// Creates a system_user account: a Firebase Auth user + a users/{uid} profile
// document with role = "system_user". Only invoked by system_admin accounts.
const createSystemUser = async (data) => {
    const { email, password, firstName, lastName, middleName, nameSuffix } = data;
    const nameParts = normalizeNameParts({
        firstName,
        lastName,
        middleName,
        nameSuffix,
    });

    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail || !password || !hasNameParts(nameParts)) {
        throw new Error(
            "Email, password, first name, and last name are required."
        );
    }

    const textError = getTextFieldError({ firstName, lastName, middleName, nameSuffix })
        || getTextFieldError({ email }, { email: 254 });

    if (textError) {
        throw new Error(textError);
    }

    const passwordError = getPasswordError(password);

    if (passwordError) {
        throw new Error(passwordError);
    }

    const authUser = await admin.auth().createUser({
        email: normalizedEmail,
        password,
        emailVerified: false,
    });

    const userRef = db.collection("users").doc(authUser.uid);

    await userRef.set({
        email: normalizedEmail,
        role: USER_ROLE.SYSTEM_USER,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
        createdAt: FieldValue.serverTimestamp(),
        lastLogin: FieldValue.serverTimestamp(),
        profile: {
            firstName: nameParts.firstName,
            lastName: nameParts.lastName,
            middleName: nameParts.middleName || "",
            nameSuffix: nameParts.nameSuffix || "",
            profileImage: "",
        },
    });

    const createdUser = await userRef.get();

    return {
        uid: createdUser.id,
        ...withDecoratedProfile(createdUser.data()),
    };
};

// Lists system_user accounts, newest first. Optionally filters to active only.
const listSystemUsers = async (includeInactive = true) => {
    // NOTE: Avoid orderBy("createdAt") here because a composite Firestore index
    // (role asc, createdAt desc) is required for where()+orderBy on different
    // fields. We keep filtering server-side and sort in memory so the query
    // stays a single-field query that needs no composite index.
    const snapshot = await db
        .collection("users")
        .where("role", "==", USER_ROLE.SYSTEM_USER)
        .get();

    const users = snapshot.docs.map((doc) =>
        withDecoratedProfile({
            uid: doc.id,
            ...doc.data(),
        })
    );

    users.sort((a, b) => {
        const toMs = (v) => {
            if (!v) return 0;
            if (v && typeof v.toMillis === "function") return v.toMillis();
            if (v instanceof Date) return v.getTime();
            return 0;
        };
        return toMs(b.createdAt) - toMs(a.createdAt);
    });

    return users;
};

// Updates a system_user account's profile fields and/or activation state.
const updateSystemUser = async (uid, data) => {
    const userRef = db.collection("users").doc(uid);

    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        throw new Error("System user not found.");
    }

    const currentUser = userDoc.data();

    if (currentUser.role !== USER_ROLE.SYSTEM_USER) {
        throw new Error("Target account is not a system user.");
    }

    const textError = getTextFieldError(data);

    if (textError) {
        throw new Error(textError);
    }

    data = normalizeNameParts(data);

    const updateData = {};

    const currentProfile = currentUser.profile || {};
    const currentNameParts = {
        firstName: currentProfile.firstName,
        lastName: currentProfile.lastName,
        middleName: currentProfile.middleName,
        nameSuffix: currentProfile.nameSuffix,
    };
    const nextNameParts = {
        firstName:
            data.firstName !== undefined
                ? data.firstName
                : currentNameParts.firstName,
        lastName:
            data.lastName !== undefined
                ? data.lastName
                : currentNameParts.lastName,
        middleName:
            data.middleName !== undefined
                ? data.middleName
                : currentNameParts.middleName || "",
        nameSuffix:
            data.nameSuffix !== undefined
                ? data.nameSuffix
                : currentNameParts.nameSuffix || "",
    };

    if (data.firstName !== undefined) {
        updateData["profile.firstName"] = data.firstName;
    }
    if (data.lastName !== undefined) {
        updateData["profile.lastName"] = data.lastName;
    }
    if (data.middleName !== undefined) {
        updateData["profile.middleName"] = data.middleName;
    }
    if (data.nameSuffix !== undefined) {
        updateData["profile.nameSuffix"] = data.nameSuffix;
    }

    if (data.accountStatus !== undefined) {
        if (!Object.values(ACCOUNT_STATUS).includes(data.accountStatus)) {
            throw new Error("Invalid account status.");
        }

        updateData.accountStatus = data.accountStatus;

        // Firestore check in firebaseAuth blocks API calls immediately; this
        // also stops the account from signing in again.
        const disabled = data.accountStatus !== ACCOUNT_STATUS.ACTIVE;
        await admin.auth().updateUser(uid, { disabled });
        if (disabled) {
            await admin.auth().revokeRefreshTokens(uid);
        }
    }

    updateData.updatedAt = FieldValue.serverTimestamp();

    await userRef.update(updateData);

    const updatedUser = await userRef.get();

    return {
        uid: updatedUser.id,
        ...withDecoratedProfile(updatedUser.data()),
    };
};

module.exports = {
    createSystemUser,
    listSystemUsers,
    updateSystemUser,
};