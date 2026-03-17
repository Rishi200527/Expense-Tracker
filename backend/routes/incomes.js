const router = require('express').Router();
const Income = require('../models/Income');
const { protect } = require('../middleware/authMiddleware');

// GET all incomes for the logged in user
router.route('/').get(protect, async (req, res) => {
    try {
        const incomes = await Income.find({ user: req.user.id }).sort({ date: -1 });
        res.json(incomes);
    } catch (err) {
        res.status(400).json({ message: 'Error fetching incomes: ' + err.message });
    }
});

// POST new income
router.route('/').post(protect, async (req, res) => {
    try {
        const { description, amount, category, date } = req.body;

        if (!description || !amount || !category || !date) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const newIncome = new Income({
            user: req.user.id,
            description,
            amount: Number(amount),
            category,
            date
        });

        const savedIncome = await newIncome.save();
        res.json(savedIncome);
    } catch (err) {
        res.status(400).json({ message: 'Error saving income: ' + err.message });
    }
});

// DELETE income
router.route('/:id').delete(protect, async (req, res) => {
    try {
        const income = await Income.findById(req.params.id);

        if (!income) {
            return res.status(404).json({ message: 'Income not found' });
        }

        if (income.user.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        await Income.findByIdAndDelete(req.params.id);
        res.json({ message: 'Income deleted', id: req.params.id });
    } catch (err) {
        res.status(400).json({ message: 'Error deleting income: ' + err.message });
    }
});

// UPDATE income
router.route('/:id').put(protect, async (req, res) => {
    try {
        const { description, amount, category, date } = req.body;
        const income = await Income.findById(req.params.id);

        if (!income) {
            return res.status(404).json({ message: 'Income not found' });
        }

        if (income.user.toString() !== req.user.id) {
            return res.status(401).json({ message: 'User not authorized' });
        }

        const updatedIncome = await Income.findByIdAndUpdate(
            req.params.id,
            { description, amount, category, date },
            { new: true }
        );

        res.json(updatedIncome);
    } catch (err) {
        res.status(400).json({ message: 'Error updating income: ' + err.message });
    }
});

module.exports = router;
