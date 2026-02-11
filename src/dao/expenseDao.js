const Expense = require("../model/expense");
const Group = require("../model/group");

const expenseDao = {
  createExpense: async (data) => {
    const newExpense = new Expense(data);
    return await newExpense.save();
  },

  getExpensesByGroupId: async (groupId) => {
    return await Expense.find({ groupId }).sort({ createdAt: -1 });
  },

  getExpenseSummary: async (groupId) => {
    const expenses = await Expense.find({ groupId });
    const balances = {};

    // Calculate net balances for each member
    expenses.forEach((expense) => {
      // Person who paid gets credited
      if (!balances[expense.paidBy]) {
        balances[expense.paidBy] = 0;
      }
      balances[expense.paidBy] += expense.totalAmount;

      // Each split member gets debited their share
      expense.splits.forEach((split) => {
        if (!balances[split.memberEmail]) {
          balances[split.memberEmail] = 0;
        }
        balances[split.memberEmail] -= split.amount;
      });
    });

    // Convert to array format with who owes whom
    const summary = Object.entries(balances).map(([email, balance]) => ({
      memberEmail: email,
      netBalance: balance,
      status: balance > 0 ? "owed" : balance < 0 ? "owes" : "settled",
    }));

    return summary;
  },

  settleGroup: async (groupId) => {
    // Mark all expenses as paid
    await Expense.updateMany(
      { groupId },
      { $set: { "splits.$[].isPaid": true } }
    );

    // Update group payment status
    const group = await Group.findByIdAndUpdate(
      groupId,
      {
        paymentStatus: {
          isPaid: true,
          date: Date.now(),
        },
      },
      { new: true }
    );

    return group;
  },
};

module.exports = expenseDao;
