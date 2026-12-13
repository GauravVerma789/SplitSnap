const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    amount: {
      type: Number, // Amount stored in paise
      required: true,
      min: 1,
    },

    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    splitBetween: [
      {
        memberId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
        },

        amount: {
          type: Number, // Share in paise
          required: true,
          min: 0,
        },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);