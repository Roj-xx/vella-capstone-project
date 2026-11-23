// Same rules the mobile registration screen enforces.
const getPasswordError = (password) => {
    if (typeof password !== "string" || password.length < 8) {
        return "Password must be at least 8 characters long.";
    }
    if (password.length > 128) {
        return "Password must be at most 128 characters long.";
    }
    if (
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[^A-Za-z0-9]/.test(password)
    ) {
        return "Password must include an uppercase letter, a lowercase letter, a number, and a special character.";
    }
    return null;
};

module.exports = { getPasswordError };
