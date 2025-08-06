import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  plan: {
    type: String,
    enum: ['free', 'trial', 'basic', 'pro', 'enterprise'],
    default: 'free'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'cancelled', 'expired', 'pending'],
    default: 'active'
  },
  billingCycle: {
    type: String,
    enum: ['monthly', 'yearly'],
    default: 'monthly'
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD', 'EUR']
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: true
  },
  autoRenew: {
    type: Boolean,
    default: true
  },
  features: {
    maxLeads: {
      type: Number,
      default: 100
    },
    maxMessages: {
      type: Number,
      default: 1000
    },
    maxAutoReplies: {
      type: Number,
      default: 5
    },
    maxUsers: {
      type: Number,
      default: 1
    },
    analyticsAccess: {
      type: Boolean,
      default: false
    },
    apiAccess: {
      type: Boolean,
      default: false
    },
    prioritySupport: {
      type: Boolean,
      default: false
    },
    customBranding: {
      type: Boolean,
      default: false
    },
    webhookSupport: {
      type: Boolean,
      default: false
    }
  },
  usage: {
    currentLeads: {
      type: Number,
      default: 0
    },
    currentMessages: {
      type: Number,
      default: 0
    },
    currentAutoReplies: {
      type: Number,
      default: 0
    },
    currentUsers: {
      type: Number,
      default: 1
    },
    lastReset: {
      type: Date,
      default: Date.now
    }
  },
  payment: {
    razorpaySubscriptionId: String,
    razorpayCustomerId: String,
    lastPaymentDate: Date,
    nextPaymentDate: Date,
    paymentMethod: {
      type: String,
      enum: ['card', 'netbanking', 'upi', 'wallet']
    },
    failedPayments: {
      type: Number,
      default: 0
    }
  },
  trial: {
    isTrialUsed: {
      type: Boolean,
      default: false
    },
    trialStartDate: Date,
    trialEndDate: Date,
    trialPlan: String
  },
  discounts: [{
    code: String,
    amount: Number,
    type: {
      type: String,
      enum: ['percentage', 'fixed']
    },
    appliedAt: {
      type: Date,
      default: Date.now
    }
  }],
  notes: [{
    content: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Indexes for better performance
subscriptionSchema.index({ user: 1 });
subscriptionSchema.index({ status: 1 });
subscriptionSchema.index({ endDate: 1 });
subscriptionSchema.index({ 'payment.razorpaySubscriptionId': 1 });

// Virtual for days remaining
subscriptionSchema.virtual('daysRemaining').get(function() {
  const now = new Date();
  const endDate = new Date(this.endDate);
  const timeDiff = endDate.getTime() - now.getTime();
  return Math.ceil(timeDiff / (1000 * 3600 * 24));
});

// Virtual for is expired
subscriptionSchema.virtual('isExpired').get(function() {
  return new Date() > this.endDate;
});

// Virtual for is trial
subscriptionSchema.virtual('isTrial').get(function() {
  return this.trial.isTrialUsed && 
         this.trial.trialEndDate && 
         new Date() <= this.trial.trialEndDate;
});

// Method to check if feature is available
subscriptionSchema.methods.hasFeature = function(featureName) {
  return this.features[featureName] === true;
};

// Method to check usage limit
subscriptionSchema.methods.isWithinLimit = function(featureName) {
  const maxAllowed = this.features[`max${featureName.charAt(0).toUpperCase() + featureName.slice(1)}`];
  const currentUsage = this.usage[`current${featureName.charAt(0).toUpperCase() + featureName.slice(1)}`];
  
  if (maxAllowed === -1) return true; // Unlimited
  return currentUsage < maxAllowed;
};

// Method to increment usage
subscriptionSchema.methods.incrementUsage = function(featureName, amount = 1) {
  const usageField = `current${featureName.charAt(0).toUpperCase() + featureName.slice(1)}`;
  this.usage[usageField] = (this.usage[usageField] || 0) + amount;
  return this.save();
};

// Method to reset usage (for monthly/yearly reset)
subscriptionSchema.methods.resetUsage = function() {
  this.usage.currentMessages = 0;
  this.usage.lastReset = new Date();
  return this.save();
};

// Method to extend subscription
subscriptionSchema.methods.extend = function(months = 1) {
  const currentEnd = this.endDate > new Date() ? this.endDate : new Date();
  this.endDate = new Date(currentEnd.setMonth(currentEnd.getMonth() + months));
  this.status = 'active';
  return this.save();
};

// Method to cancel subscription
subscriptionSchema.methods.cancel = function() {
  this.status = 'cancelled';
  this.autoRenew = false;
  return this.save();
};

// Static method to get plan features
subscriptionSchema.statics.getPlanFeatures = function(planName) {
  const plans = {
    free: {
      maxLeads: 50,
      maxMessages: 500,
      maxAutoReplies: 2,
      maxUsers: 1,
      analyticsAccess: false,
      apiAccess: false,
      prioritySupport: false,
      customBranding: false,
      webhookSupport: false
    },
    basic: {
      maxLeads: 500,
      maxMessages: 5000,
      maxAutoReplies: 10,
      maxUsers: 2,
      analyticsAccess: true,
      apiAccess: false,
      prioritySupport: false,
      customBranding: false,
      webhookSupport: false
    },
    pro: {
      maxLeads: 2000,
      maxMessages: 20000,
      maxAutoReplies: 50,
      maxUsers: 5,
      analyticsAccess: true,
      apiAccess: true,
      prioritySupport: true,
      customBranding: true,
      webhookSupport: true
    },
    enterprise: {
      maxLeads: -1, // Unlimited
      maxMessages: -1, // Unlimited
      maxAutoReplies: -1, // Unlimited
      maxUsers: -1, // Unlimited
      analyticsAccess: true,
      apiAccess: true,
      prioritySupport: true,
      customBranding: true,
      webhookSupport: true
    }
  };
  
  return plans[planName] || plans.free;
};

// Static method to get expiring subscriptions
subscriptionSchema.statics.getExpiring = function(days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    status: 'active',
    endDate: { $lte: futureDate, $gte: new Date() }
  }).populate('user', 'name email');
};

// Pre-save hook to update end date based on billing cycle
subscriptionSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('billingCycle') || this.isModified('startDate')) {
    const start = new Date(this.startDate);
    if (this.billingCycle === 'yearly') {
      this.endDate = new Date(start.setFullYear(start.getFullYear() + 1));
    } else {
      this.endDate = new Date(start.setMonth(start.getMonth() + 1));
    }
  }
  next();
});

// Static methods
subscriptionSchema.statics.getAmountForPlan = function(plan, billingCycle = 'monthly') {
  const pricing = {
    free: { monthly: 0, yearly: 0 },
    basic: { monthly: 999, yearly: 9999 },
    pro: { monthly: 2999, yearly: 29999 },
    enterprise: { monthly: 9999, yearly: 99999 }
  };
  
  return pricing[plan]?.[billingCycle] || 0;
};

subscriptionSchema.statics.calculateEndDate = function(billingCycle = 'monthly', startDate = new Date()) {
  const date = new Date(startDate);
  if (billingCycle === 'yearly') {
    date.setFullYear(date.getFullYear() + 1);
  } else {
    date.setMonth(date.getMonth() + 1);
  }
  return date;
};

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;
