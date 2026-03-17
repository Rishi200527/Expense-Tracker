const router = require('express').Router();
const mongoose = require('mongoose');
const Group = require('../models/Group');
const { protect } = require('../middleware/authMiddleware');

// POST /api/groups/create
router.post('/create', protect, async (req, res) => {
    try {
        const { groupName, members } = req.body;
        // members is expected to be array of { name, email }

        if (!groupName || groupName.trim() === '') return res.status(400).json({ message: 'Group Name is required' });

        // Add creator as a member automatically
        const allMembers = [
            { name: req.user.name, email: req.user.email, userId: req.user._id, _id: new mongoose.Types.ObjectId() },
            ...(members || []).map(m => ({ ...m, _id: new mongoose.Types.ObjectId() }))
        ];

        const group = await Group.create({
            name: groupName,
            members: allMembers,
            createdBy: req.user.id
        });

        res.status(201).json(group);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// GET /api/groups/my
// Returns groups where the user is a member (matched by email or userId)
router.get('/my', protect, async (req, res) => {
    try {
        const groups = await Group.find({
            $or: [
                { 'members.userId': req.user.id },
                { 'members.email': req.user.email }
            ]
        }).sort({ createdAt: -1 });
        res.json(groups);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// GET /api/groups/:id
router.get('/:id', protect, async (req, res) => {
    try {
        const group = await Group.findById(req.params.id);
        if (!group) return res.status(404).json({ message: 'Group not found' });

        // Simple security check: is user a member?
        const isMember = group.members.some(m =>
            (m.userId && m.userId.toString() === req.user.id) ||
            m.email === req.user.email
        );

        if (!isMember) return res.status(403).json({ message: 'Not authorized' });

        res.json(group);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// POST /api/groups/:id/expense
router.post('/:id/expense', protect, async (req, res) => {
    try {
        const { description, amount, paidBy, splitBetween, category } = req.body;
        // paidBy should be member _id (subdocument id)

        const group = await Group.findById(req.params.id);
        if (!group) return res.status(404).json({ message: 'Group not found' });

        // Check if user is member
        const isMember = group.members.some(m =>
            (m.userId && m.userId.toString() === req.user.id) ||
            m.email === req.user.email
        );
        if (!isMember) return res.status(403).json({ message: 'Not authorized' });

        const newExpense = {
            description,
            amount: Number(amount),
            myContribution: Number(req.body.myContribution || 0),
            paidBy, // _id of the member in the group
            splits: req.body.splits || [], // Expecting calculated splits from frontend
            category: category || 'General',
            date: new Date()
        };

        group.expenses.push(newExpense);
        await group.save();

        res.json(group);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
