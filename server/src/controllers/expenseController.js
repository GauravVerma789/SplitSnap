const Expense = require("../models/Expense");
const Group = require("../models/Group");

// Check whether authenticated user belongs to group
const isGroupMember = (group, userId) => {
  return group.members.some(
    (member) => member.user?.toString() === userId.toString()
  );
};

// Add a new expense
const addExpense = async (req, res) => {
  try {
    const { groupId, description, amount, paidBy } = req.body;

    if (!groupId || !description?.trim() || !amount || !paidBy) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({
        message: "Amount must be a positive integer in paise",
      });
    }

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    // Authorization check
    if (!isGroupMember(group, req.user._id)) {
      return res.status(403).json({
        message: "You are not authorized to add expenses to this group",
      });
    }

    // Verify payer belongs to group
    const payerExists = group.members.some(
      (member) => member._id.toString() === paidBy
    );

    if (!payerExists) {
      return res.status(400).json({
        message: "Payer is not a member of this group",
      });
    }

    // Split equally among all members
    const members = group.members;
    const baseShare = Math.floor(amount / members.length);
    const remainder = amount % members.length;

    const splitBetween = members.map((member, index) => ({
      memberId: member._id,
      amount: baseShare + (index < remainder ? 1 : 0),
    }));

    const expense = await Expense.create({
      group: groupId,
      description: description.trim(),
      amount,
      paidBy,
      splitBetween,
    });

    const io = req.app.get("io");

    io.to(`group:${groupId}`).emit("expense_updated", {
      groupId,
    });

    return res.status(201).json({
      message: "Expense added successfully",
      expense,
    });
  } catch (error) {
    console.error("Add expense error:", error);

    return res.status(500).json({
      message: "Failed to add expense",
    });
  }
};

// Get group expenses
const getGroupExpenses = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    // Authorization check
    if (!isGroupMember(group, req.user._id)) {
      return res.status(403).json({
        message: "You are not authorized to view these expenses",
      });
    }

    const expenses = await Expense.find({
      group: groupId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Expenses fetched successfully",
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error("Get expenses error:", error);

    return res.status(500).json({
      message: "Failed to fetch expenses",
    });
  }
};

module.exports = {
  addExpense,
  getGroupExpenses,
};
