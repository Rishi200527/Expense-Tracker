const router = require('express').Router();
const Expense = require('../models/Expense');
const { protect } = require('../middleware/authMiddleware');
const { exportExcel } = require('../controllers/exportController');
const { exportPDF } = require('../controllers/exportPDFController');
const mongoose = require('mongoose');

// GET all expenses with filters
router.get('/', protect, async (req, res) => {
    try {
        const { type, group, month, year, filter } = req.query;
        let query = { user: req.user.id };

        if (type) query.type = type;
        if (group) query.group = group;

        if (filter) {
            let dateFilter = {};
            const now = new Date();
            if (filter === 'weekly') {
                dateFilter = { $gte: new Date(now.setDate(now.getDate() - 7)) };
            } else if (filter === 'monthly') {
                dateFilter = { $gte: new Date(now.getFullYear(), now.getMonth(), 1) };
            } else if (filter === 'yearly') {
                dateFilter = { $gte: new Date(now.getFullYear(), 0, 1) };
            }
            query.date = dateFilter;
        } else if (month && year) {
            const start = new Date(year, month - 1, 1);
            const end = new Date(year, month, 0, 23, 59, 59);
            query.date = { $gte: start, $lte: end };
        }

        const expenses = await Expense.find(query).sort({ date: -1 });
        res.json(expenses);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// POST new expense
router.post('/add', protect, async (req, res) => {
    try {
        const { description, amount, category, date, type, group, transactionType } = req.body;
        const newExpense = new Expense({
            user: req.user.id,
            description,
            amount,
            category,
            date,
            type: type || 'personal',
            group: group || null,
            transactionType: transactionType || 'expense'
        });
        const saved = await newExpense.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// PUT update expense
router.put('/:id', protect, async (req, res) => {
    try {
        const { description, amount, category, date, transactionType } = req.body;
        const expense = await Expense.findById(req.params.id);

        if (!expense) {
            return res.status(404).json({ message: 'Expense not found' });
        }

        if (expense.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        expense.description = description || expense.description;
        expense.amount = amount || expense.amount;
        expense.category = category || expense.category;
        expense.date = date || expense.date;
        expense.transactionType = transactionType || expense.transactionType;

        const updated = await expense.save();
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE expense
router.delete('/:id', protect, async (req, res) => {
    try {
        const expense = await Expense.findById(req.params.id);

        if (!expense) {
            return res.status(404).json({ message: 'Expense not found' });
        }

        if (expense.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await expense.deleteOne();
        res.json({ message: 'Expense deleted successfully' });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Stats: Daily (LineChart)
router.get('/stats/daily', protect, async (req, res) => {
    try {
        const { month, year } = req.query;
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);

        const stats = await Expense.aggregate([
            {
                $match: {
                    user: new mongoose.Types.ObjectId(req.user.id),
                    date: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: { $dayOfMonth: "$date" },
                    total: { $sum: "$amount" }
                }
            },
            { $sort: { "_id": 1 } }
        ]);
        res.json(stats);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Stats: Monthly (BarChart)
router.get('/stats/monthly', protect, async (req, res) => {
    try {
        const { year } = req.query;
        const start = new Date(year, 0, 1);
        const end = new Date(year, 11, 31);

        const stats = await Expense.aggregate([
            {
                $match: {
                    user: new mongoose.Types.ObjectId(req.user.id),
                    date: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: { $month: "$date" },
                    total: { $sum: "$amount" }
                }
            },
            { $sort: { "_id": 1 } }
        ]);
        res.json(stats);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Stats: Monthly by Selection (for MonthlyExpense component)
router.get('/stats/monthly-by-selection', protect, async (req, res) => {
    try {
        const { month, year } = req.query;
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0, 23, 59, 59);

        const expenses = await Expense.find({
            user: new mongoose.Types.ObjectId(req.user.id),
            date: { $gte: start, $lte: end }
        });

        const total = expenses.reduce((sum, e) => sum + e.amount, 0);

        res.json({
            month: parseInt(month),
            year: parseInt(year),
            total,
            count: expenses.length
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Stats: Weekly Breakdown (Week-1 to Week-5 for a month)
router.get('/stats/weekly-breakdown', protect, async (req, res) => {
    try {
        const { month, year } = req.query;
        const monthStart = new Date(year, month - 1, 1);
        const monthEnd = new Date(year, month, 0, 23, 59, 59);

        // Get all expenses for the month
        const expenses = await Expense.find({
            user: new mongoose.Types.ObjectId(req.user.id),
            date: { $gte: monthStart, $lte: monthEnd }
        });

        // Group by week
        const weeks = [1, 2, 3, 4, 5].map(weekNum => {
            const weekStart = new Date(year, month - 1, (weekNum - 1) * 7 + 1);
            const weekEnd = new Date(year, month - 1, weekNum * 7, 23, 59, 59);

            // Ensure we don't go beyond the month
            if (weekEnd > monthEnd) {
                weekEnd.setTime(monthEnd.getTime());
            }

            const weekExpenses = expenses.filter(e => {
                const expenseDate = new Date(e.date);
                return expenseDate >= weekStart && expenseDate <= weekEnd;
            });

            const total = weekExpenses.reduce((sum, e) => sum + e.amount, 0);

            return {
                week: weekNum,
                total,
                startDate: weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0],
                count: weekExpenses.length
            };
        });

        res.json(weeks);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Get Weekly Details (Daily stats + transactions for a specific week)
router.get('/weekly-details', protect, async (req, res) => {
    try {
        const { year, month, week } = req.query;

        // Calculate week date range
        const weekStart = new Date(year, month - 1, (week - 1) * 7 + 1);
        const weekEnd = new Date(year, month - 1, week * 7, 23, 59, 59);

        // Ensure we don't go beyond the month
        const monthEnd = new Date(year, month, 0, 23, 59, 59);
        if (weekEnd > monthEnd) {
            weekEnd.setTime(monthEnd.getTime());
        }

        // Get all transactions for the week
        const transactions = await Expense.find({
            user: new mongoose.Types.ObjectId(req.user.id),
            date: { $gte: weekStart, $lte: weekEnd }
        }).sort({ date: -1 });

        // Group by day for daily stats
        const dailyStats = await Expense.aggregate([
            {
                $match: {
                    user: new mongoose.Types.ObjectId(req.user.id),
                    date: { $gte: weekStart, $lte: weekEnd }
                }
            },
            {
                $group: {
                    _id: { $dayOfMonth: "$date" },
                    total: { $sum: "$amount" },
                    count: { $sum: 1 }
                }
            },
            { $sort: { "_id": 1 } }
        ]);

        res.json({
            weekInfo: {
                week: parseInt(week),
                month: parseInt(month),
                year: parseInt(year),
                startDate: weekStart.toISOString().split('T')[0],
                endDate: weekEnd.toISOString().split('T')[0]
            },
            dailyStats: dailyStats.map(d => ({
                day: d._id,
                amount: d.total,
                count: d.count
            })),
            transactions
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Export routes
router.get('/export/excel', protect, exportExcel);
router.get('/export/pdf', protect, exportPDF);

// Get Balance (Income - Expense)
router.get('/balance/total', protect, async (req, res) => {
    try {
        const expenses = await Expense.find({ user: req.user.id });

        const income = expenses
            .filter(e => e.transactionType === 'income')
            .reduce((sum, e) => sum + e.amount, 0);

        const expense = expenses
            .filter(e => e.transactionType === 'expense')
            .reduce((sum, e) => sum + e.amount, 0);

        res.json({
            income,
            expense,
            balance: income - expense
        });
    } catch (error) {
        res.status(500).json({ message: 'Error calculating balance' });
    }
});

module.exports = router;
