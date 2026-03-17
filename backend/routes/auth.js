const express = require('express');
const router = express.Router();
const User = require('../models/User');
const mongoose = require('mongoose');

// Middleware to check MongoDB connection
const checkDBConnection = (req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
        console.error('❌ MongoDB not connected. ReadyState:', mongoose.connection.readyState);
        return res.status(503).json({
            message: 'Database connection unavailable. Please try again later.'
        });
    }
    next();
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', checkDBConnection, async (req, res) => {
    const { name, email, password } = req.body;

    console.log('📝 Register attempt:', { name, email, passwordLength: password?.length });

    if (!name || !email || !password) {
        console.log('❌ Missing fields');
        return res.status(400).json({ message: 'Please add all fields' });
    }

    if (password.length < 6) {
        console.log('❌ Password too short');
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    try {
        const userExists = await User.findOne({ email });

        if (userExists) {
            console.log('❌ User already exists:', email);
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({ name, email, password });

        if (user) {
            req.session.userId = user.id;
            console.log('✅ User registered successfully:', { id: user.id, email: user.email });
            res.status(201).json({
                _id: user.id,
                name: user.name,
                email: user.email
            });
        } else {
            console.log('❌ Failed to create user');
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        console.error('❌ Registration error:', error);
        res.status(500).json({ message: 'Server error: ' + error.message });
    }
});

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', checkDBConnection, async (req, res) => {
    const { email, password } = req.body;

    console.log('🔐 Login attempt:', { email, passwordLength: password?.length });

    if (!email || !password) {
        console.log('❌ Missing credentials');
        return res.status(400).json({ message: 'Please provide email and password' });
    }

    try {
        const user = await User.findOne({ email });

        if (!user) {
            console.log('❌ User not found:', email);
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await user.matchPassword(password);
        console.log('🔑 Password match:', isMatch);

        if (user && isMatch) {
            req.session.userId = user.id;
            console.log('✅ Login successful:', { id: user.id, email: user.email, sessionId: req.session.userId });
            res.json({
                _id: user.id,
                name: user.name,
                email: user.email
            });
        } else {
            console.log('❌ Invalid password for:', email);
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({ message: 'Server error: ' + error.message });
    }
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Public
router.post('/logout', (req, res) => {
    req.session = null;
    res.json({ message: 'Logged out successfully' });
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const { protect } = require('../middleware/authMiddleware');
router.get('/me', protect, async (req, res) => {
    res.json(req.user);
});

module.exports = router;
