import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid token or user deactivated.' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token.' });
  }
};

// Check subscription middleware
const checkSubscription = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const subscription = await Subscription.getActiveSubscription(userId);
    
    if (!subscription) {
      return res.status(403).json({ 
        message: 'No active subscription found. Please upgrade your plan.',
        subscriptionRequired: true
      });
    }

    if (subscription.isExpired()) {
      // Update subscription status to expired
      subscription.status = 'expired';
      await subscription.save();
      
      return res.status(403).json({ 
        message: 'Your subscription has expired. Please renew to continue.',
        subscriptionExpired: true
      });
    }

    req.subscription = subscription;
    next();
  } catch (error) {
    console.error('Subscription check error:', error);
    res.status(500).json({ message: 'Error checking subscription status.' });
  }
};

// Admin role middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin role required.' });
  }
  next();
};

// Check feature access middleware
const checkFeatureAccess = (featureName) => {
  return (req, res, next) => {
    const subscription = req.subscription;
    
    if (!subscription.features[featureName]) {
      return res.status(403).json({ 
        message: `This feature is not available in your current plan. Please upgrade.`,
        featureRestricted: true,
        feature: featureName
      });
    }
    
    next();
  };
};

// Check usage limits middleware
const checkUsageLimit = (limitType) => {
  return async (req, res, next) => {
    try {
      const subscription = req.subscription;
      const userId = req.user._id;
      
      let currentCount = 0;
      const limit = subscription.features[limitType];
      
      // Get current usage based on limit type
      switch (limitType) {
        case 'maxAutoReplies':
          const { default: AutoReply } = await import('../models/AutoReply.js');
          currentCount = await AutoReply.countDocuments({ userId, isActive: true });
          break;
          
        case 'maxLeads':
          const { default: Lead } = await import('../models/Lead.js');
          currentCount = await Lead.countDocuments({ userId, isActive: true });
          break;
          
        case 'maxAgents':
          currentCount = await User.countDocuments({ 
            _id: { $ne: userId }, 
            isActive: true 
          });
          break;
          
        default:
          return next();
      }
      
      if (currentCount >= limit) {
        return res.status(403).json({ 
          message: `You have reached the limit for ${limitType}. Please upgrade your plan.`,
          limitReached: true,
          currentCount,
          limit
        });
      }
      
      req.currentUsage = { [limitType]: currentCount };
      next();
    } catch (error) {
      console.error('Usage limit check error:', error);
      res.status(500).json({ message: 'Error checking usage limits.' });
    }
  };
};

export {
  authenticate,
  checkSubscription,
  requireAdmin,
  checkFeatureAccess,
  checkUsageLimit,
};
