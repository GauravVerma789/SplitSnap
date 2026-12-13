
const express = require("express");
const router = express.Router();

const {
  addExpense,
  getGroupExpenses,
} = require("../controllers/expenseController");

const protect = require("../middleware/authMiddleware");

router.post("/", protect, addExpense);
router.get("/group/:groupId", protect, getGroupExpenses);

module.exports = router;
