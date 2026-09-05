const express = require("express");

const router = express.Router();

const firebaseAuth = require("../middleware/firebaseAuth");
const systemAdminAuth = require("../middleware/systemAdminAuth");

const {
    createUser,
    listUsers,
    updateUser,
} = require("../controllers/systemAdminController");

router.post(
    "/system-users",
    firebaseAuth,
    systemAdminAuth,
    createUser
);

router.get(
    "/system-users",
    firebaseAuth,
    systemAdminAuth,
    listUsers
);

router.put(
    "/system-users/:uid",
    firebaseAuth,
    systemAdminAuth,
    updateUser
);

module.exports = router;