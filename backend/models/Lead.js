import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Lead name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    index: true
  },
  whatsappNumber: {
    type: String,
    trim: true,
    index: true,
    default: function() {
      return this.phone; // Default to phone if not provided
    }
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  status: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'converted', 'lost'],
    default: 'new'
  },
  source: {
    type: String,
    enum: ['whatsapp', 'website', 'referral', 'social-media', 'advertisement', 'cold-call', 'email', 'other'],
    default: 'whatsapp'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  company: {
    type: String,
    trim: true
  },
  position: {
    type: String,
    trim: true
  },
  value: {
    type: Number,
    min: 0,
    default: 0
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD', 'EUR', 'GBP']
  },
  notes: [{
    content: {
      type: String,
      required: true
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    trim: true
  }],
  lastContact: {
    type: Date
  },
  nextFollowUp: {
    type: Date
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  whatsappData: {
    lastMessageId: String,
    conversationId: String,
    isBlocked: {
      type: Boolean,
      default: false
    },
    optedOut: {
      type: Boolean,
      default: false
    }
  },
  customFields: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better performance
leadSchema.index({ assignedTo: 1 });
leadSchema.index({ status: 1 });
leadSchema.index({ phone: 1 });
leadSchema.index({ whatsappNumber: 1 });
leadSchema.index({ email: 1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ nextFollowUp: 1 });
leadSchema.index({ priority: 1 });
leadSchema.index({ 'whatsappData.conversationId': 1 });

// Compound index to ensure unique whatsapp number per user (sparse to allow nulls)
leadSchema.index({ whatsappNumber: 1, assignedTo: 1 }, { unique: true, sparse: true });

// Pre-save middleware to ensure whatsappNumber is set
leadSchema.pre('save', function(next) {
  if (!this.whatsappNumber && this.phone) {
    this.whatsappNumber = this.phone;
  }
  next();
});

// Virtual for full name
leadSchema.virtual('fullName').get(function() {
  return this.name;
});

// Method to add note
leadSchema.methods.addNote = function(content, userId) {
  this.notes.push({
    content,
    addedBy: userId,
    addedAt: new Date()
  });
  return this.save();
};

// Method to update last contact
leadSchema.methods.updateLastContact = function() {
  this.lastContact = new Date();
  return this.save();
};

// Static method to get leads by status
leadSchema.statics.getByStatus = function(status, userId) {
  return this.find({ status, assignedTo: userId, isActive: true })
    .populate('assignedTo', 'name email')
    .sort({ updatedAt: -1 });
};

// Static method to get leads requiring follow-up
leadSchema.statics.getFollowUpDue = function(userId) {
  return this.find({
    assignedTo: userId,
    nextFollowUp: { $lte: new Date() },
    status: { $nin: ['closed-won', 'closed-lost'] },
    isActive: true
  }).populate('assignedTo', 'name email')
    .sort({ nextFollowUp: 1 });
};

const Lead = mongoose.model('Lead', leadSchema);

export default Lead;
