const expenseDao = require("../dao/expenseDao");
const groupDao = require("../dao/groupDao");

const expenseController = {
  addExpense: async (request, response) => {
    try {
      const user = request.user;
      const { groupId, description, totalAmount, paidBy, splitType, excludedMembers, customSplits } = request.body;

      // Validate group exists
      const group = await groupDao.getGroupDetails(groupId);
      if (!group) {
        return response.status(404).json({ message: "Group not found" });
      }

      let splits = [];

      if (splitType === "EQUAL") {
        // Equal split among all members (or excluded members)
        let members = group.membersEmail;
        if (excludedMembers && Array.isArray(excludedMembers)) {
          members = members.filter(email => !excludedMembers.includes(email));
        }
        
        const splitAmount = totalAmount / members.length;
        splits = members.map(email => ({
          memberEmail: email,
          amount: splitAmount,
          isPaid: false
        }));

      } else if (splitType === "UNEQUAL" || splitType === "CUSTOM") {
        // Custom amounts for each member
        if (!customSplits || !Array.isArray(customSplits)) {
          return response.status(400).json({ message: "Custom splits required for UNEQUAL/CUSTOM split type" });
        }
        splits = customSplits.map(split => ({
          memberEmail: split.memberEmail,
          amount: split.amount,
          isPaid: false
        }));
      }

      const newExpense = await expenseDao.createExpense({
        groupId,
        description,
        totalAmount,
        paidBy: paidBy || user.email,
        splitType,
        splits,
      });

      response.status(201).json({
        message: "Expense added successfully",
        expense: newExpense,
      });
    } catch (error) {
      console.error(error);
      response.status(500).json({ message: "Internal server error" });
    }
  },

  getGroupExpenses: async (request, response) => {
    try {
      const { groupId } = request.params;
      const expenses = await expenseDao.getExpensesByGroupId(groupId);
      response.status(200).json(expenses);
    } catch (error) {
      response.status(500).json({ message: "Error fetching expenses" });
    }
  },

  getExpenseSummary: async (request, response) => {
    try {
      const { groupId } = request.params;
      const summary = await expenseDao.getExpenseSummary(groupId);
      response.status(200).json(summary);
    } catch (error) {
      response.status(500).json({ message: "Error calculating summary" });
    }
  },

  settleGroup: async (request, response) => {
    try {
      const { groupId } = request.params;
      const group = await expenseDao.settleGroup(groupId);
      response.status(200).json({
        message: "Group settled successfully",
        group,
      });
    } catch (error) {
      response.status(500).json({ message: "Error settling group" });
    }
  },
};

module.exports = expenseController;
