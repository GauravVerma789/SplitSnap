
const express = require("express");
const router = express.Router();

const {
  getSettlementSuggestions,
  recordSettlement,
} = require("../controllers/settlementController");

const protect = require("../middleware/authMiddleware");

router.get("/:groupId/suggestions", protect, getSettlementSuggestions);
router.post("/:groupId", protect, recordSettlement);

module.exports = router;
