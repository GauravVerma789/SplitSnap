
const express = require("express");
const router = express.Router();

const {
  getGroupBalances,
} = require("../controllers/balanceController");

const protect = require("../middleware/authMiddleware");

router.get("/:groupId", protect, getGroupBalances);

module.exports = router;
