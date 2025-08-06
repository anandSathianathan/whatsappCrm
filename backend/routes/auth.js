import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
// import Subscription from '../models/Subscription.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, businessName, businessType, phone } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create user
    const user = new User({
      name,
      email,
      password,
      businessName,
      businessType,
      phone
    });

    await user.save();

    // Create free subscription for new user
    const freeFeatures = {
      maxLeads: 50,
      maxMessages: 500,
      maxAutoReplies: 2,
      maxUsers: 1,
      analyticsAccess: false,
      apiAccess: false,
      prioritySupport: false
    };

    const subscription = {
      user: user._id,
      plan: 'free',
      amount: 0,
      features: freeFeatures
    };

    // For now, just set a simple subscription reference
    user.subscription = null; // We'll implement this properly later
    await user.save();

    // Generate token
    const token = user.generateAuthToken();

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        phone: user.phone,
        role: user.role
      },
      token,
      subscription: {
        plan: subscription.plan,
        status: 'active',
        features: subscription.features
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email }).populate('subscription');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = user.generateAuthToken();

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        phone: user.phone,
        role: user.role,
        lastLogin: user.lastLogin
      },
      token,
      subscription: user.subscription ? {
        plan: user.subscription.plan,
        status: user.subscription.status,
        features: user.subscription.features,
        daysRemaining: user.subscription.daysRemaining
      } : null
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get current user profile
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('subscription')
      .select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        phone: user.phone,
        role: user.role,
        whatsappConfig: user.whatsappConfig,
        settings: user.settings,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      },
      subscription: user.subscription ? {
        plan: user.subscription.plan,
        status: user.subscription.status,
        features: user.subscription.features,
        usage: user.subscription.usage,
        daysRemaining: user.subscription.daysRemaining,
        isExpired: user.subscription.isExpired
      } : null
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Verify token
router.get('/verify', authenticate, (req, res) => {
  res.json({ 
    valid: true, 
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    }
  });
});

export default router;
