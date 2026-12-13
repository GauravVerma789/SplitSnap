const Group = require("../models/Group");
const Expense = require("../models/Expense");
const Settlement = require("../models/Settlement");
const mongoose = require("mongoose");

const getUserMembership = (group, userId) => {
  return group.members.find(
    (member) => member.user?.toString() === userId.toString()
  );
};

const getSettlementSuggestions = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    const membership = getUserMembership(group, req.user._id);

    if (!membership) {
      return res.status(403).json({
        message: "You are not authorized to view these settlements",
      });
    }

    const expenses = await Expense.find({ group: groupId });
    const settlements = await Settlement.find({ group: groupId });

    const balances = {};

    group.members.forEach((member) => {
      balances[member._id.toString()] = {
        memberId: member._id,
        name: member.name,
        balance: 0,
      };
    });

    // Calculate expense balances
    expenses.forEach((expense) => {
      const payerId = expense.paidBy.toString();

      if (balances[payerId]) {
        balances[payerId].balance += expense.amount;
      }

      expense.splitBetween.forEach((split) => {
        const memberId = split.memberId.toString();

        if (balances[memberId]) {
          balances[memberId].balance -= split.amount;
        }
      });
    });

    // Account for completed settlements
    settlements.forEach((settlement) => {
      const paidBy = settlement.paidBy.toString();
      const paidTo = settlement.paidTo.toString();

      if (balances[paidBy]) {
        balances[paidBy].balance += settlement.amount;
      }

      if (balances[paidTo]) {
        balances[paidTo].balance -= settlement.amount;
      }
    });

    const debtors = [];
    const creditors = [];

    Object.values(balances).forEach((member) => {
      if (member.balance < 0) {
        debtors.push({
          ...member,
          amount: -member.balance,
        });
      } else if (member.balance > 0) {
        creditors.push({
          ...member,
          amount: member.balance,
        });
      }
    });

    const suggestions = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const amount = Math.min(debtors[i].amount, creditors[j].amount);

      suggestions.push({
        from: {
          memberId: debtors[i].memberId,
          name: debtors[i].name,
        },
        to: {
          memberId: creditors[j].memberId,
          name: creditors[j].name,
        },
        amount,
        amountRupees: amount / 100,
      });

      debtors[i].amount -= amount;
      creditors[j].amount -= amount;

      if (debtors[i].amount === 0) i++;
      if (creditors[j].amount === 0) j++;
    }

    return res.status(200).json({
      message: "Settlement suggestions generated",
      suggestions,
    });
  } catch (error) {
    console.error("Settlement suggestion error:", error);

    return res.status(500).json({
      message: "Failed to generate settlement suggestions",
    });
  }
};

const recordSettlement = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { paidBy, paidTo, amount } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(groupId) ||
      !mongoose.Types.ObjectId.isValid(paidBy) ||
      !mongoose.Types.ObjectId.isValid(paidTo)
    ) {
      return res.status(400).json({
        message: "Invalid group or member ID",
      });
    }

    if (paidBy === paidTo) {
      return res.status(400).json({
        message: "A member cannot pay themselves",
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

    const membership = getUserMembership(group, req.user._id);

    if (!membership) {
      return res.status(403).json({
        message: "You are not authorized to record settlements",
      });
    }

    if (membership._id.toString() !== paidBy) {
      return res.status(403).json({
        message: "You can only record payments made by yourself",
      });
    }

    const payerExists = group.members.some(
      (member) => member._id.toString() === paidBy
    );

    const receiverExists = group.members.some(
      (member) => member._id.toString() === paidTo
    );

    if (!payerExists || !receiverExists) {
      return res.status(400).json({
        message: "Both members must belong to this group",
      });
    }

    // Calculate current outstanding balances
    const expenses = await Expense.find({ group: groupId });
    const settlements = await Settlement.find({ group: groupId });

    const balances = {};

    group.members.forEach((member) => {
      balances[member._id.toString()] = 0;
    });

    expenses.forEach((expense) => {
      balances[expense.paidBy.toString()] += expense.amount;

      expense.splitBetween.forEach((split) => {
        const memberId = split.memberId.toString();

        if (balances[memberId] !== undefined) {
          balances[memberId] -= split.amount;
        }
      });
    });

    settlements.forEach((settlement) => {
      balances[settlement.paidBy.toString()] += settlement.amount;
      balances[settlement.paidTo.toString()] -= settlement.amount;
    });

    // Verify the payment is actually owed
    if (balances[paidBy] >= 0 || balances[paidTo] <= 0) {
      return res.status(400).json({
        message:
          "These members do not have an outstanding debt in this direction",
      });
    }

    const maximumPayment = Math.min(-balances[paidBy], balances[paidTo]);

    if (amount > maximumPayment) {
      return res.status(400).json({
        message: "Settlement amount exceeds the outstanding debt",
        maximumPayment,
        maximumPaymentRupees: maximumPayment / 100,
      });
    }

    const settlement = await Settlement.create({
      group: groupId,
      paidBy,
      paidTo,
      amount,
    });

    return res.status(201).json({
      message: "Settlement recorded successfully",
      settlement,
    });
  } catch (error) {
    console.error("Record settlement error:", error);

    return res.status(500).json({
      message: "Failed to record settlement",
    });
  }
};

module.exports = { getSettlementSuggestions, recordSettlement };
