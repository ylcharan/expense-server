const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    description: { type: String, required: true },
    totalAmount: { type: Number, required: true },
    paidBy: { type: String, required: true }, // email of person who paid
    splitType: { 
        type: String, 
        enum: ['EQUAL', 'UNEQUAL', 'CUSTOM'], 
        default: 'EQUAL' 
    },
    splits: [{
        memberEmail: { type: String, required: true },
        amount: { type: Number, required: true },
        isPaid: { type: Boolean, default: false }
    }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Expense', expenseSchema);
