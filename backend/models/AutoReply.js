import mongoose from 'mongoose';

const autoReplySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Auto reply name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  trigger: {
    type: String,
    enum: ['keyword', 'first-message', 'business-hours', 'after-hours', 'no-agent-available'],
    required: true
  },
  conditions: {
    keywords: [{
      type: String,
      trim: true
    }],
    exactMatch: {
      type: Boolean,
      default: false
    },
    caseSensitive: {
      type: Boolean,
      default: false
    },
    businessHours: {
      enabled: {
        type: Boolean,
        default: false
      },
      timezone: {
        type: String,
        default: 'UTC'
      },
      schedule: {
        monday: { start: String, end: String, enabled: { type: Boolean, default: true } },
        tuesday: { start: String, end: String, enabled: { type: Boolean, default: true } },
        wednesday: { start: String, end: String, enabled: { type: Boolean, default: true } },
        thursday: { start: String, end: String, enabled: { type: Boolean, default: true } },
        friday: { start: String, end: String, enabled: { type: Boolean, default: true } },
        saturday: { start: String, end: String, enabled: { type: Boolean, default: false } },
        sunday: { start: String, end: String, enabled: { type: Boolean, default: false } }
      }
    }
  },
  response: {
    type: String,
    required: [true, 'Response message is required'],
    maxlength: [1000, 'Response cannot exceed 1000 characters']
  },
  delay: {
    type: Number,
    min: 0,
    max: 300, // Max 5 minutes
    default: 0
  },
  priority: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  isActive: {
    type: Boolean,
    default: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  usage: {
    totalTriggers: {
      type: Number,
      default: 0
    },
    lastTriggered: Date,
    successfulReplies: {
      type: Number,
      default: 0
    },
    failedReplies: {
      type: Number,
      default: 0
    }
  },
  settings: {
    onlyFirstMessage: {
      type: Boolean,
      default: false
    },
    cooldownPeriod: {
      type: Number, // in minutes
      default: 0
    },
    maxTriggersPerDay: {
      type: Number,
      default: 0 // 0 means unlimited
    }
  }
}, {
  timestamps: true
});

// Indexes for better performance
autoReplySchema.index({ assignedTo: 1, isActive: 1 });
autoReplySchema.index({ trigger: 1 });
autoReplySchema.index({ priority: -1 });
autoReplySchema.index({ 'conditions.keywords': 1 });

// Virtual for trigger count today
autoReplySchema.virtual('triggersToday').get(function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // This would need to be calculated with aggregation in practice
  return 0;
});

// Method to check if auto reply should trigger
autoReplySchema.methods.shouldTrigger = function(message, isFirstMessage = false) {
  if (!this.isActive) return false;
  
  const now = new Date();
  
  // Check cooldown period
  if (this.settings.cooldownPeriod > 0 && this.usage.lastTriggered) {
    const cooldownEnd = new Date(this.usage.lastTriggered);
    cooldownEnd.setMinutes(cooldownEnd.getMinutes() + this.settings.cooldownPeriod);
    if (now < cooldownEnd) return false;
  }
  
  // Check first message only setting
  if (this.settings.onlyFirstMessage && !isFirstMessage) return false;
  
  switch (this.trigger) {
    case 'keyword':
      return this.checkKeywordMatch(message.content);
    case 'first-message':
      return isFirstMessage;
    case 'business-hours':
      return this.isWithinBusinessHours(now);
    case 'after-hours':
      return !this.isWithinBusinessHours(now);
    default:
      return false;
  }
};

// Method to check keyword match
autoReplySchema.methods.checkKeywordMatch = function(messageContent) {
  if (!this.conditions.keywords || this.conditions.keywords.length === 0) return false;
  
  let content = messageContent;
  if (!this.conditions.caseSensitive) {
    content = content.toLowerCase();
  }
  
  return this.conditions.keywords.some(keyword => {
    let searchKeyword = this.conditions.caseSensitive ? keyword : keyword.toLowerCase();
    
    if (this.conditions.exactMatch) {
      return content === searchKeyword;
    } else {
      return content.includes(searchKeyword);
    }
  });
};

// Method to check business hours
autoReplySchema.methods.isWithinBusinessHours = function(date) {
  if (!this.conditions.businessHours.enabled) return true;
  
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = dayNames[date.getDay()];
  const daySchedule = this.conditions.businessHours.schedule[dayName];
  
  if (!daySchedule || !daySchedule.enabled) return false;
  
  const currentTime = date.getHours() * 60 + date.getMinutes();
  const [startHour, startMinute] = daySchedule.start.split(':').map(Number);
  const [endHour, endMinute] = daySchedule.end.split(':').map(Number);
  
  const startTime = startHour * 60 + startMinute;
  const endTime = endHour * 60 + endMinute;
  
  return currentTime >= startTime && currentTime <= endTime;
};

// Method to increment usage
autoReplySchema.methods.incrementUsage = function(success = true) {
  this.usage.totalTriggers += 1;
  this.usage.lastTriggered = new Date();
  
  if (success) {
    this.usage.successfulReplies += 1;
  } else {
    this.usage.failedReplies += 1;
  }
  
  return this.save();
};

// Static method to get active auto replies for user
autoReplySchema.statics.getActiveForUser = function(userId) {
  return this.find({ 
    assignedTo: userId, 
    isActive: true 
  }).sort({ priority: -1 });
};

// Static method to find matching auto reply
autoReplySchema.statics.findMatch = function(message, userId, isFirstMessage = false) {
  return this.find({ 
    assignedTo: userId, 
    isActive: true 
  }).sort({ priority: -1 }).then(autoReplies => {
    return autoReplies.find(autoReply => 
      autoReply.shouldTrigger(message, isFirstMessage)
    );
  });
};

const AutoReply = mongoose.model('AutoReply', autoReplySchema);

export default AutoReply;
