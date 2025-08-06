import express from 'express';
import Subscription from '../models/Subscription.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get user's subscription status
router.get('/status', authenticate, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const subscription = await Subscription.findOne({ user: userId });
    
    if (!subscription) {
      // Return default free plan status
      return res.json({
        plan: 'free',
        status: 'active',
        features: {
          maxLeads: 50,
          maxMessages: 500,
          maxAutoReplies: 2,
          maxUsers: 1,
          analyticsAccess: false,
          apiAccess: false,
          prioritySupport: false
        },
        usage: {
          leads: 0,
          messages: 0,
          autoReplies: 0
        },
        daysRemaining: null,
        isExpired: false
      });
    }

    res.json({
      plan: subscription.plan,
      status: subscription.status,
      features: subscription.features,
      usage: subscription.usage || {},
      daysRemaining: subscription.daysRemaining,
      isExpired: subscription.isExpired
    });
  } catch (error) {
    console.error('Error fetching subscription status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Start trial
router.post('/trial', authenticate, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    console.log('Starting trial for user:', userId);
    
    let subscription = await Subscription.findOne({ user: userId });
    
    const trialFeatures = {
      maxLeads: 100,
      maxMessages: 1000,
      maxAutoReplies: 5,
      maxUsers: 2,
      analyticsAccess: true,
      apiAccess: false,
      prioritySupport: false
    };

    const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

    if (subscription) {
      console.log('Updating existing subscription to trial');
      // Update existing subscription to trial
      subscription.plan = 'trial';
      subscription.status = 'active';
      subscription.features = trialFeatures;
      subscription.endDate = trialEndDate;
      subscription.amount = 0;
      await subscription.save();
    } else {
      console.log('Creating new trial subscription');
      // Create new trial subscription
      subscription = new Subscription({
        user: userId,
        plan: 'trial',
        status: 'active',
        amount: 0,
        features: trialFeatures,
        endDate: trialEndDate
      });
      await subscription.save();
    }

    res.json({
      message: 'Trial started successfully',
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        features: subscription.features,
        daysRemaining: 7
      }
    });
  } catch (error) {
    console.error('Error starting trial:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create payment order
router.post('/create-order', authenticate, async (req, res) => {
  try {
    const { planType } = req.body;

    if (!planType || !['monthly', 'yearly'].includes(planType)) {
      return res.status(400).json({ message: 'Invalid plan type' });
    }

    // Mock payment order creation (replace with actual Razorpay integration)
    const orderId = 'order_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const amount = planType === 'monthly' ? 999 : 9999; // Amount in INR

    res.json({
      orderId,
      amount,
      currency: 'INR',
      planType,
      message: 'Payment order created successfully'
    });
  } catch (error) {
    console.error('Error creating payment order:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's subscription
router.get('/me', authenticate, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({ user: req.user._id });
    
    if (!subscription) {
      return res.status(404).json({ message: 'No subscription found' });
    }

    res.json(subscription);
  } catch (error) {
    console.error('Error fetching subscription:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all subscriptions (admin only)
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * parseInt(limit);

    const query = {};
    if (status) {
      query.status = status;
    }

    const subscriptions = await Subscription.find(query)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Subscription.countDocuments(query);

    res.json({
      subscriptions,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / parseInt(limit)),
        count: subscriptions.length,
        totalItems: total
      }
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create subscription
router.post('/', authenticate, async (req, res) => {
  try {
    const { plan, billingCycle = 'monthly' } = req.body;

    // Check if user already has a subscription
    const existingSubscription = await Subscription.findOne({ user: req.user._id });
    if (existingSubscription) {
      return res.status(400).json({ message: 'User already has a subscription' });
    }

    const subscription = new Subscription({
      user: req.user._id,
      plan,
      billingCycle,
      amount: Subscription.getAmountForPlan(plan, billingCycle),
      endDate: Subscription.calculateEndDate(billingCycle)
    });

    await subscription.save();
    res.status(201).json(subscription);
  } catch (error) {
    console.error('Error creating subscription:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update subscription
router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const subscription = await Subscription.findByIdAndUpdate(
      id, 
      updates, 
      { new: true, runValidators: true }
    );

    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    res.json(subscription);
  } catch (error) {
    console.error('Error updating subscription:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Cancel subscription
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    const subscription = await Subscription.findById(id);
    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    // Check if user owns this subscription or is admin
    if (subscription.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this subscription' });
    }

    subscription.status = 'cancelled';
    await subscription.save();

    res.json({ message: 'Subscription cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling subscription:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
