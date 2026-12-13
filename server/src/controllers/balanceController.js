
const Group = require("../models/Group");
const Expense = require("../models/Expense");
const Settlement = require("../models/Settlement");

const getGroupBalances = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    // Verify authenticated user belongs to this group
    const isMember = group.members.some(
      (member) => member.user?.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not authorized to view these balances",
      });
    }

    const expenses = await Expense.find({ group: groupId });
    const settlements = await Settlement.find({ group: groupId });

    const balances = {};

    group.members.forEach((member) => {
      balances[member._id.toString()] = {
        memberId: member._id,
        name: member.name,
        totalPaid: 0,
        totalShare: 0,
        balance: 0,
      };
    });

    // Calculate total paid and individual shares
    expenses.forEach((expense) => {
      const payerId = expense.paidBy.toString();

      if (balances[payerId]) {
        balances[payerId].totalPaid += expense.amount;
      }

      expense.splitBetween.forEach((split) => {
        const memberId = split.memberId.toString();

        if (balances[memberId]) {
          balances[memberId].totalShare += split.amount;
        }
      });
    });

    // Initial balance = total paid - total share
    Object.values(balances).forEach((member) => {
      member.balance = member.totalPaid - member.totalShare;
    });

    // Apply settlements exactly once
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

    return res.status(200).json({
      message: "Balances calculated successfully",
      group: group.name,
      balances: Object.values(balances).map((member) => ({
        ...member,
        totalPaidRupees: member.totalPaid / 100,
        totalShareRupees: member.totalShare / 100,
        balanceRupees: member.balance / 100,
      })),
    });
  } catch (error) {
    console.error("Balance calculation error:", error);

    return res.status(500).json({
      message: "Failed to calculate balances",
    });
  }
};

module.exports = { getGroupBalances };
