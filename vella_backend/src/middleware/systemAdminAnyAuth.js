const requireRole = require("./requireRole");
const { USER_ROLE } = require("../constants/enums");

// Grants access to both system_user (portal staff) and system_admin.
module.exports = requireRole(USER_ROLE.SYSTEM_USER, USER_ROLE.SYSTEM_ADMIN);
