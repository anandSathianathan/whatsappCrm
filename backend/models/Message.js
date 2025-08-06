import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: String,
    required: true,
    index: true
  },
  from: {
    type: String,
    required: true,
    trim: true
  },
  to: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'audio', 'video', 'document', 'location', 'contact', 'sticker', 'template'],
    default: 'text'
  },
  direction: {
    type: String,
    enum: ['inbound', 'outbound'],
    required: true
  },
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'failed', 'pending'],
    default: 'sent'
  },
  messageId: {
    type: String,
    unique: true,
    sparse: true
  },
  whatsappData: {
    type: mongoose.Schema.Types.Mixed,
    default: undefined
  },
  error: {
    type: String // Store error message if message failed to send
  },
  templateData: {
    name: String,
    language: String,
    parameters: [String]
  },
  media: {
    url: String,
    mimeType: String,
    filename: String,
    caption: String
  },
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead'
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isAutoReply: {
    type: Boolean,
    default: false
  },
  autoReplyRule: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AutoReply'
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  readAt: {
    type: Date
  },
  deliveredAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for better performance
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ assignedTo: 1, createdAt: -1 });
messageSchema.index({ from: 1, createdAt: -1 });
messageSchema.index({ to: 1, createdAt: -1 });
messageSchema.index({ messageId: 1 });
messageSchema.index({ direction: 1 });
messageSchema.index({ status: 1 });
messageSchema.index({ isAutoReply: 1 });

// Virtual for message age
messageSchema.virtual('age').get(function() {
  return Date.now() - this.createdAt.getTime();
});

// Method to mark as read
messageSchema.methods.markAsRead = function() {
  this.status = 'read';
  this.readAt = new Date();
  return this.save();
};

// Method to mark as delivered
messageSchema.methods.markAsDelivered = function() {
  this.status = 'delivered';
  this.deliveredAt = new Date();
  return this.save();
};

// Static method to get conversation
messageSchema.statics.getConversation = function(conversationId, limit = 50) {
  return this.find({ conversationId })
    .populate('lead', 'name phone email status')
    .populate('assignedTo', 'name email')
    .populate('autoReplyRule', 'name trigger')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get unread messages
messageSchema.statics.getUnreadMessages = function(userId) {
  return this.find({
    assignedTo: userId,
    direction: 'inbound',
    status: { $ne: 'read' }
  }).populate('lead', 'name phone email')
    .sort({ createdAt: -1 });
};

// Static method to get messages by phone number
messageSchema.statics.getByPhoneNumber = function(phoneNumber, userId) {
  return this.find({
    $or: [
      { from: phoneNumber },
      { to: phoneNumber }
    ],
    assignedTo: userId
  }).populate('lead', 'name phone email status')
    .sort({ createdAt: -1 });
};

// Pre-save hook to set lead if not exists
messageSchema.pre('save', async function(next) {
  if (this.direction === 'inbound' && !this.lead) {
    try {
      const Lead = mongoose.model('Lead');
      let lead = await Lead.findOne({ 
        phone: this.from, 
        assignedTo: this.assignedTo 
      });
      
      if (!lead) {
        // Create new lead
        lead = new Lead({
          name: this.whatsappData?.profile_name || `Lead ${this.from}`,
          phone: this.from,
          assignedTo: this.assignedTo,
          source: 'whatsapp',
          whatsappData: {
            conversationId: this.conversationId
          }
        });
        await lead.save();
      }
      
      this.lead = lead._id;
      
      // Update lead's last contact
      await Lead.findByIdAndUpdate(lead._id, {
        lastContact: new Date(),
        'whatsappData.lastMessageId': this.messageId,
        'whatsappData.conversationId': this.conversationId
      });
      
    } catch (error) {
      console.error('Error handling lead in message pre-save:', error);
    }
  }
  next();
});

const Message = mongoose.model('Message', messageSchema);

export default Message;
