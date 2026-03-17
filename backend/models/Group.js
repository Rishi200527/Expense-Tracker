const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    }
});

const groupExpenseSchema = new mongoose.Schema({
    description: { type: String, required: true },
    amount: { type: Number, required: true }, // Total Amount
    myContribution: { type: Number, default: 0 }, // Amount the payer contributed/consumed
    category: { type: String, required: true, default: 'General' },
    paidBy: { type: mongoose.Schema.Types.ObjectId, required: true }, // Refers to embedded member _id
    splits: [{
        memberId: { type: mongoose.Schema.Types.ObjectId },
        name: { type: String },
        amount: { type: Number } // Amount this person owes (or consumed)
    }],
    date: { type: Date, default: Date.now }
}, { timestamps: true });

const groupSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a group name'],
        trim: true
    },
    members: [memberSchema],
    expenses: [groupExpenseSchema],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Group', groupSchema);
