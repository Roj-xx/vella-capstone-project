const requireRole = require("./requireRole");
const { USER_ROLE } = require("../constants/enums");

module.exports = requireRole(USER_ROLE.SYSTEM_ADMIN);
