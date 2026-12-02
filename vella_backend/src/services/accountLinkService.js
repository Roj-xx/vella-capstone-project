const https = require("https");

const {
    admin,
    db,
    FieldValue,
} = require("../config/firebase");

const {
    REGISTRATION_TYPES,
    USER_ROLE,
} = require("../constants/enums");

const { buildFullName } = require("../helpers/nameHelpers");
const { makeOtp, verifyOtp } = require("../helpers/accountLinkOtp");
const { sendSms } = require("./smsService");

// Staff-created records (added by hand or imported) that a donor can claim.
const isClaimable = (registrationType) =>
    registrationType === REGISTRATION_TYPES.MANUAL ||
    registrationType === REGISTRATION_TYPES.IMPORTED;

const OTP_ERROR = "Invalid or expired verification code.";
const OTP_RESEND_MS = 60 * 1000;
// shortcut: resend cooldown lives in this process's memory (resets on restart,
// not shared across instances); move to a shared store if the backend scales out.
const lastOtpSent = new Map();

// Security (F5): tatanggapin lang ang Google ID token na inisyu para sa mga
// OAuth client ng VELLA (mula sa google-services.json).
const VELLA_GOOGLE_CLIENT_IDS = [
    "509480913302-93e45qoadchbbrp408eissd65vga93vb.apps.googleusercontent.com",
    "509480913302-m98ab6a4ptu1ggbv47tmk82c3iob4rku.apps.googleusercontent.com",
    "509480913302-pccq1p8ksso5p9ns26pg9ra5fh2q5kbk.apps.googleusercontent.com",
    // com.vella.app (release + debug)
    "509480913302-9ot739otbs1ut4t4teu7g4elk9nd69p4.apps.googleusercontent.com",
    "509480913302-h9v0sgsesrpa3j0a0qkqbji3cokc3mda.apps.googleusercontent.com",
];

// Na-normalize ang mobile number para saktong tugma sa kung paano ito
// iniimbak sa profile (tingnan ang RegistrationService.normalizeMobileNumber).
const normalizeMobileNumber = (raw) => {
    const digits = String(raw || "").replace(/\D/g, "");

    if (digits.startsWith("63") && digits.length === 12) {
        return "0" + digits.substring(2);
    }

    if (digits.startsWith("0") && digits.length === 11) {
        return digits;
    }

    if (digits.length === 10 && digits.startsWith("9")) {
        return "0" + digits;
    }

    return digits;
};

// Normalize ang dateOfBirth para saktong tugma sa nakaimbak na format.
const normalizeDateOfBirth = (raw) => {
    const value = String(raw || "").trim();
    if (!value) return "";

    // Para na sa "YYYY-MM-DD" o "YYYY/MM/DD" na format, ibalik ang sans-serif ika.
    const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value);
    if (iso) {
        return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
    }

    // Para sa "MM/DD/YYYY" (format na ginagamit ng mobile form) — i-convert sa ISO.
    const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    if (mdy) {
        return `${mdy[3]}-${mdy[1].padStart(2, "0")}-${mdy[2].padStart(2, "0")}`;
    }

    return value;
};

// Na-verify ang raw Google OAuth ID token (nilagdaan ng Google) gamit ang
// tokeninfo endpoint. Ibinabalik ang verified payload (email, sub, email_verified)
// o nag-throw kung invalid/expired/hindi-verified.
const verifyGoogleIdToken = (googleIdToken) => {
    return new Promise((resolve, reject) => {
        const body = `id_token=${encodeURIComponent(googleIdToken)}`;

        const request = https.request(
            {
                hostname: "oauth2.googleapis.com",
                path: "/tokeninfo",
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Content-Length": Buffer.byteLength(body),
                },
            },
            (response) => {
                let raw = "";
                response.on("data", (chunk) => (raw += chunk));
                response.on("end", () => {
                    try {
                        const payload = JSON.parse(raw);

                        if (
                            !payload ||
                            payload.error_description ||
                            Math.floor(Date.now() / 1000) > payload.exp
                        ) {
                            reject(
                                new Error("Invalid or expired Google credential.")
                            );
                            return;
                        }

                        if (!VELLA_GOOGLE_CLIENT_IDS.includes(payload.aud)) {
                            reject(
                                new Error("Invalid or expired Google credential.")
                            );
                            return;
                        }

                        if (
                            payload.email_verified !== true &&
                            payload.email_verified !== "true"
                        ) {
                            reject(
                                new Error(
                                    "Google account email is not verified."
                                )
                            );
                            return;
                        }

                        resolve(payload);
                    } catch (_) {
                        reject(
                            new Error("Unable to verify Google credential.")
                        );
                    }
                });
            }
        );

        request.on("error", () =>
            reject(new Error("Unable to verify Google credential."))
        );
        request.write(body);
        request.end();
    });
};

// Hinahanap ang isang umiiral nang account (MANUAL o APP) na tumutugma
// sa firstName+lastName+middleName+nameSuffix + dateOfBirth. Hindi na
// kasama ang mobileNumber bilang kailangan para sa tugma, dahil maaaring
// mapalitan ito sa paglipas ng panahon ng isang mobile user. Hindi rin
// kasama ang mga na-link nang account (LINKED) dahil may gumaganang
// login na ang mga iyon.
//
// Tandaan: hindi lahat ng account (lalo na ang APP) ay nag-iimbak ng
// profile.fullName sa dokumento — kaya hindi tayo nag-query sa field na iyon.
// Sa halip, mag-query sa dateOfBirth, at kumpirmahin ang pangalan sa
// pamamagitan ng pagbuong ulit ng buildFullName (kaparehong pattern ng
// createManualDonor).
const nameOf = (profile = {}) =>
    buildFullName({
        firstName: profile.firstName,
        lastName: profile.lastName,
        middleName: profile.middleName,
        nameSuffix: profile.nameSuffix,
    }).toLowerCase();

// Imported records with only an age have a placeholder birthdate (flag false).
const isUnverified = (user) => user.profile?.dateOfBirthVerified === false;

const AMBIGUOUS_ERROR =
    "We found more than one record that could be yours. Please contact the blood bank.";

// Unverified records cannot be matched by birthdate (the donor does not know
// the placeholder). Match by the number on file + name; OTP is still required.
// More than one match is never guessed: the donor is sent to the blood bank.
const findUnverifiedCandidate = async ({ nameKey, mobileKey }) => {
    if (!mobileKey) return null;
    const snapshot = await db
        .collection("users")
        .where("profile.mobileNumber", "==", mobileKey)
        .get();
    const matches = snapshot.docs
        .map((doc) => ({ uid: doc.id, ...doc.data() }))
        .filter(
            (user) =>
                user.role === USER_ROLE.USER &&
                isClaimable(user.registrationType) &&
                isUnverified(user) &&
                nameOf(user.profile) === nameKey
        );
    if (matches.length > 1) throw new Error(AMBIGUOUS_ERROR);
    return matches[0] || null;
};

const findManualCandidate = async (
    { firstName, lastName, middleName, nameSuffix, mobileNumber, dateOfBirth },
    { allowUnverified = true } = {}
) => {
    const nameKey = buildFullName({ firstName, lastName, middleName, nameSuffix }).toLowerCase();
    const dobKey = normalizeDateOfBirth(dateOfBirth);
    const mobileKey = normalizeMobileNumber(mobileNumber);

    if (!nameKey) {
        return null;
    }

    const snapshot = dobKey
        ? await db.collection("users").where("profile.dateOfBirth", "==", dobKey).get()
        : { docs: [] };

    // Donor accounts lang (MANUAL, APP, LINKED) na tugma ang pangalan.
    const matches = snapshot.docs
        .map((doc) => ({ uid: doc.id, ...doc.data() }))
        // Placeholder birthdates must never match a typed one.
        .filter((user) => user.role === USER_ROLE.USER && !isUnverified(user) && nameOf(user.profile) === nameKey);

    // Security (F1): ang MANUAL record ay maaari lang i-claim kung tugma rin
    // ang mobile number na nakaimbak dito — hindi sapat ang pangalan + DOB.
    // Ang APP/LINKED match ay para lang sa duplicate detection, kaya
    // pangalan + DOB pa rin ang basehan doon.
    const manualMatch = matches.find(
        (user) =>
            isClaimable(user.registrationType) &&
            mobileKey !== "" &&
            normalizeMobileNumber(user.profile?.mobileNumber) === mobileKey
    );

    if (manualMatch) return manualMatch;

    const unverified = allowUnverified ? await findUnverifiedCandidate({ nameKey, mobileKey }) : null;

    return (
        unverified ||
        matches.find(
            (user) => !isClaimable(user.registrationType)
        ) ||
        null
    );
};

// "09171234567" -> "09•••••4567"
const maskMobileNumber = (value) => {
    const digits = String(value || "");
    if (digits.length < 6) return digits ? "•".repeat(digits.length) : "";
    return digits.slice(0, 2) + "•".repeat(digits.length - 6) + digits.slice(-4);
};

// "juan.delacruz@gmail.com" -> "j•••@gmail.com"
const maskEmail = (value) => {
    const [local, domain] = String(value || "").split("@");
    if (!local || !domain) return "";
    return local[0] + "•••@" + domain;
};

// Display info para sa record-found screen. Security (F2): naka-mask ang
// mobile number at hanggang munisipyo/probinsya lang ang address. Ang
// pangalan at DOB ay ipinasok mismo ng user kaya ligtas ibalik.
const buildCandidateInfo = (user) => {
    const profile = user.profile || {};

    const address = [
        profile.municipality,
        profile.province,
    ].filter((part) => part).join(", ");

    return {
        registrationType: user.registrationType || "",
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        middleName: profile.middleName || "",
        nameSuffix: profile.nameSuffix || "",
        fullName:
            profile.fullName ||
            buildFullName(profile) ||
            "",
        dateOfBirth: profile.dateOfBirth || "",
        dateOfBirthVerified: profile.dateOfBirthVerified !== false,
        gender: profile.gender || "",
        // A manual match requires the caller to already know this number, and
        // older APKs send it back when claiming, so it must not be masked.
        mobileNumber:
            isClaimable(user.registrationType)
                ? profile.mobileNumber || ""
                : maskMobileNumber(profile.mobileNumber),
        address,
    };
};

// Texts a one-time code to the number saved on the matched staff-made record.
// Claiming the record requires that code, so knowing the name, birthdate and
// number is no longer enough.
const sendLinkOtp = async (details, { now = Date.now() } = {}) => {
    const candidate = await findManualCandidate(details);

    if (!candidate) {
        throw new Error("No matching manual account found.");
    }

    if (!isClaimable(candidate.registrationType)) {
        throw new Error(
            "An account already exists for this mobile number. Please log in instead."
        );
    }

    const wait = (lastOtpSent.get(candidate.uid) || 0) + OTP_RESEND_MS - now;
    if (wait > 0) {
        throw new Error(`Please wait ${Math.ceil(wait / 1000)} seconds before requesting a new code.`);
    }

    const number = candidate.profile?.mobileNumber;
    const code = makeOtp(candidate.uid, now);
    const sent = await sendSms(
        number,
        `VELLA: Your code to link your donor record is ${code}. It expires in 10 minutes. Never share this code.`
    );

    if (!sent.ok) {
        throw new Error("We couldn't send the verification code. Please try again.");
    }

    lastOtpSent.set(candidate.uid, now);
    return {
        sentTo: maskMobileNumber(number),
        resendAfterSeconds: OTP_RESEND_MS / 1000,
    };
};

// Ikinokonekta ang email + password ng registrant sa natuklasang manual
// account. Gumagawa ng Firebase Auth user na may CHOSEN UID na katumbas ng
// umiiral nang ML-... doc ID — kaya walang kailangang i-rewrite na dokumento
// (donationRecords, drive/request participants, admin joins, atbp.).
const linkManualAccount = async ({
    email,
    password,
    firstName,
    lastName,
    middleName,
    nameSuffix,
    mobileNumber,
    dateOfBirth,
    otp,
}) => {
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail) {
        throw new Error("Email is required.");
    }

    if (!password) {
        throw new Error("Password is required.");
    }

    const candidate = await findManualCandidate({
        firstName,
        lastName,
        middleName,
        nameSuffix,
        mobileNumber,
        dateOfBirth,
    });

    if (!candidate) {
        throw new Error("No matching manual account found.");
    }

    const uid = candidate.uid;

    // Tanging ang MANUAL (walang credential) na account ang pwede i-link at
    // patunayan ng Firebase Auth user. Ang APP account ay may umiiral nang
    // login — ituring na duplicate at mag-log in sa halip.
    if (!isClaimable(candidate.registrationType)) {
        throw new Error(
            "An account already exists for this mobile number. Please log in instead."
        );
    }

    // Kung may Auth user na sa UID na ito, na-link na ito dati.
    let authUser = null;
    try {
        authUser = await admin.auth().getUser(uid);
    } catch (_) {
        authUser = null;
    }

    if (authUser) {
        // Nag-log in na lang ang donor gamit ang dating credential.
        throw new Error(
            "This account has already been linked. Please log in instead."
        );
    }

    if (!verifyOtp(uid, otp)) {
        throw new Error(OTP_ERROR);
    }

    await admin.auth().createUser({
        uid,
        email: normalizedEmail,
        password,
        emailVerified: false,
    });

    await db
        .collection("users")
        .doc(uid)
        .update({
            email: normalizedEmail,
            registrationType: REGISTRATION_TYPES.LINKED,
            lastLogin: FieldValue.serverTimestamp(),
            linkedAt: FieldValue.serverTimestamp(),
        });

    const linkedUserDoc = await db
        .collection("users")
        .doc(uid)
        .get();

    return {
        uid,
        ...linkedUserDoc.data(),
    };
};

// Ikinokonekta ang isang Google-signed-in registrant sa natuklasang MANUAL
// account. Hindi makokontrol ng Google auth ang uid, kaya:
//   1. I-verify ang Firebase ID token ng pansamantalang Google (googleUid).
//   2. Hanapin ang MANUAL candidate (PII match — kaparehong flow ng email).
//   3. I-delete ang googleUid auth user (para hindi mag-collide ang email
//      sa bagong account) at gumawa ng auth user na may uid = ML-... + email.
//   4. Mag-mint ng custom token para sa ML-... para mai-link ng client ang
//      Google provider dito. Napananatili nito ang donation history.
const linkGoogleAccount = async ({
    firebaseToken,
    firstName,
    lastName,
    middleName,
    nameSuffix,
    mobileNumber,
    dateOfBirth,
    otp,
}) => {
    if (!firebaseToken) {
        throw new Error("Authentication token is required.");
    }

    const decoded = await admin.auth().verifyIdToken(firebaseToken);

    const providerId =
        decoded.firebase?.sign_in_provider || "";

    if (providerId !== "google.com") {
        throw new Error("Google sign-in is required for this flow.");
    }

    const googleUid = decoded.uid;
    const email = String(decoded.email || "").trim().toLowerCase();

    if (!email) {
        throw new Error(
            "A verified Google account with an email is required."
        );
    }

    const candidate = await findManualCandidate({
        firstName,
        lastName,
        middleName,
        nameSuffix,
        mobileNumber,
        dateOfBirth,
    });

    if (!candidate) {
        throw new Error("No matching manual account found.");
    }

    if (!isClaimable(candidate.registrationType)) {
        throw new Error(
            "An account already exists for this mobile number. Please log in instead."
        );
    }

    const uid = candidate.uid;

    let existingAuthUser = null;
    try {
        existingAuthUser = await admin.auth().getUser(uid);
    } catch (_) {
        existingAuthUser = null;
    }

    if (existingAuthUser) {
        throw new Error(
            "This account has already been linked. Please log in instead."
        );
    }

    if (!verifyOtp(uid, otp)) {
        throw new Error(OTP_ERROR);
    }

    // Alisin ang pansamantalang Google user para magamit ang email sa bagong
    // auth user na may uid = ML-... (email uniqueness ng Firebase).
    try {
        await admin.auth().deleteUser(googleUid);
    } catch (_) {
        // Kung hindi na ma-delete (nawala na), tuloy pa rin ang flow.
    }

    await admin.auth().createUser({
        uid,
        email,
        emailVerified: true,
    });

    await db
        .collection("users")
        .doc(uid)
        .update({
            email,
            registrationType: REGISTRATION_TYPES.LINKED,
            lastLogin: FieldValue.serverTimestamp(),
            linkedAt: FieldValue.serverTimestamp(),
        });

    const customToken = await admin.auth().createCustomToken(uid);

    return {
        uid,
        customToken,
    };
};

// Para sa LOGIN: kapag ang Google email ay kabilang na sa isang umiiral nang
// email+password account (LINKED o APP), i-konekta ito nang seamless. Server-side
// munang nai-verify ang pagmamay-ari ng Google account (tokeninfo) bago mag-mint
// ng custom token para sa target account. Pagkatapos ay ine-link na ng client
// ang Google provider dito.
const linkGoogleLogin = async ({ googleIdToken, email }) => {
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!googleIdToken) {
        throw new Error("Google ID token is required.");
    }

    if (!normalizedEmail) {
        throw new Error("Email is required.");
    }

    const payload = await verifyGoogleIdToken(googleIdToken);

    const tokenEmail = String(payload.email || "").trim().toLowerCase();

    if (!tokenEmail || tokenEmail !== normalizedEmail) {
        throw new Error("Google account email does not match.");
    }

    let targetUser = null;
    try {
        targetUser = await admin.auth().getUserByEmail(normalizedEmail);
    } catch (_) {
        targetUser = null;
    }

    if (!targetUser) {
        throw new Error("No account found with this email.");
    }

    const providerIds = (targetUser.providerData || []).map(
        (provider) => provider.providerId
    );

    if (providerIds.includes("google.com")) {
        throw new Error("This account is already linked to Google.");
    }

    const customToken = await admin.auth().createCustomToken(targetUser.uid);

    return {
        uid: targetUser.uid,
        customToken,
    };
};

// Ibinabalik ang email ng umiiral nang APP (duplicate) account na tumutugma
// sa impormasyon ng registrant. Ginagamit ito sa DonorRecordDuplicateScreen
// upang maipakita kung aling email ang naka-link na sa account na iyon.
const getDuplicateEmail = async ({
    firstName,
    lastName,
    middleName,
    nameSuffix,
    mobileNumber,
    dateOfBirth,
}) => {
    const candidate = await findManualCandidate(
        { firstName, lastName, middleName, nameSuffix, mobileNumber, dateOfBirth },
        { allowUnverified: false }
    );

    if (!candidate) {
        return null;
    }

    // Tanging ang email ng umiiral nang APP account (duplicate) ang ipapakita.
    if (candidate.registrationType !== REGISTRATION_TYPES.APP) {
        return null;
    }

    const email = maskEmail(candidate.email);
    return email ? { email } : null;
};

module.exports = {
    findManualCandidate,
    buildCandidateInfo,
    sendLinkOtp,
    linkManualAccount,
    linkGoogleAccount,
    linkGoogleLogin,
    getDuplicateEmail,
    normalizeMobileNumber,
    normalizeDateOfBirth,
    buildFullName,
    maskMobileNumber,
    maskEmail,
    AMBIGUOUS_ERROR,
};
