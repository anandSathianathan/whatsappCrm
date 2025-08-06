import express from 'express';
import Message from '../models/Message.js';
import Lead from '../models/Lead.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all messages
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      conversationId,
      direction,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = { assignedTo: req.user.id };
    
    // Add filters
    if (conversationId) filter.conversationId = conversationId;
    if (direction) filter.direction = direction;
    if (status) filter.status = status;
    
    // Add search
    if (search) {
      filter.$or = [
        { content: { $regex: search, $options: 'i' } },
        { from: { $regex: search, $options: 'i' } },
        { to: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const messages = await Message.find(filter)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('lead', 'name phone email status')
      .populate('assignedTo', 'name email')
      .populate('autoReplyRule', 'name trigger');

    const total = await Message.countDocuments(filter);

    res.json({
      messages,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: messages.length,
        totalRecords: total
      }
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get message statistics (MUST come before /:id route)
router.get('/stats/overview', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalMessages,
      inboundMessages,
      outboundMessages,
      unreadCount,
      todayMessages,
      autoReplyMessages
    ] = await Promise.all([
      Message.countDocuments({ assignedTo: userId }),
      Message.countDocuments({ assignedTo: userId, direction: 'inbound' }),
      Message.countDocuments({ assignedTo: userId, direction: 'outbound' }),
      Message.countDocuments({ 
        assignedTo: userId, 
        direction: 'inbound', 
        status: { $ne: 'read' } 
      }),
      Message.countDocuments({ 
        assignedTo: userId, 
        createdAt: { $gte: today } 
      }),
      Message.countDocuments({ assignedTo: userId, isAutoReply: true })
    ]);

    const stats = {
      totalMessages,
      inboundMessages,
      outboundMessages,
      unreadCount,
      todayMessages,
      autoReplyMessages,
      responseRate: inboundMessages > 0 ? 
        ((outboundMessages / inboundMessages) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get message stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get message statistics - simple stats endpoint
router.get('/stats', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalMessages,
      inboundMessages,
      outboundMessages,
      unreadCount,
      todayMessages,
      autoReplyMessages
    ] = await Promise.all([
      Message.countDocuments({ assignedTo: userId }),
      Message.countDocuments({ assignedTo: userId, direction: 'inbound' }),
      Message.countDocuments({ assignedTo: userId, direction: 'outbound' }),
      Message.countDocuments({ 
        assignedTo: userId, 
        direction: 'inbound', 
        status: { $ne: 'read' } 
      }),
      Message.countDocuments({ 
        assignedTo: userId, 
        createdAt: { $gte: today } 
      }),
      Message.countDocuments({ assignedTo: userId, isAutoReply: true })
    ]);

    const stats = {
      totalMessages,
      inboundMessages,
      outboundMessages,
      unreadCount,
      todayMessages,
      autoReplyMessages,
      responseRate: inboundMessages > 0 ? 
        ((outboundMessages / inboundMessages) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get message stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get recent conversations (MUST come before /:id route)
router.get('/conversations/recent', authenticate, async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const userId = req.user.id;

    const recentConversations = await Message.aggregate([
      { $match: { assignedTo: userId } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$conversationId',
          lastMessage: { $first: '$$ROOT' },
          messageCount: { $sum: 1 },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$direction', 'inbound'] },
                  { $ne: ['$status', 'read'] }
                ]},
                1,
                0
              ]
            }
          }
        }
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
      { $limit: parseInt(limit) },
      {
        $lookup: {
          from: 'leads',
          localField: 'lastMessage.lead',
          foreignField: '_id',
          as: 'lead'
        }
      },
      { $unwind: { path: '$lead', preserveNullAndEmptyArrays: true } }
    ]);

    res.json({
      conversations: recentConversations,
      total: recentConversations.length
    });
  } catch (error) {
    console.error('Get recent conversations error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get message by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ message: 'Invalid message ID format' });
    }

    const message = await Message.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    })
      .populate('lead', 'name phone email status')
      .populate('assignedTo', 'name email')
      .populate('autoReplyRule', 'name trigger');

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    res.json(message);
  } catch (error) {
    console.error('Get message error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get conversation messages
router.get('/conversation/:conversationId', authenticate, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50 } = req.query;

    const messages = await Message.getConversation(conversationId, parseInt(limit));

    // Filter messages for the authenticated user
    const userMessages = messages.filter(msg => 
      msg.assignedTo._id.toString() === req.user.id
    );

    res.json({
      conversationId,
      messages: userMessages,
      count: userMessages.length
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Send message
router.post('/send', authenticate, async (req, res) => {
  try {
    const {
      to,
      content,
      type = 'text',
      conversationId,
      leadId
    } = req.body;

    if (!to || !content) {
      return res.status(400).json({ message: 'Recipient and content are required' });
    }

    // Generate conversation ID if not provided
    const msgConversationId = conversationId || `${req.user.id}_${to}`;

    const message = new Message({
      conversationId: msgConversationId,
      from: req.user.phone || 'system', // Should be user's WhatsApp number
      to,
      content,
      type,
      direction: 'outbound',
      status: 'sent',
      assignedTo: req.user.id,
      lead: leadId
    });

    await message.save();
    await message.populate('lead', 'name phone email status');
    await message.populate('assignedTo', 'name email');

    // Update lead's last contact if lead is provided
    if (leadId) {
      await Lead.findByIdAndUpdate(leadId, {
        lastContact: new Date(),
        'whatsappData.lastMessageId': message._id,
        'whatsappData.conversationId': msgConversationId
      });
    }

    // Here you would integrate with WhatsApp Business API
    // to actually send the message

    res.status(201).json({
      message: 'Message sent successfully',
      data: message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(400).json({ message: 'Failed to send message', error: error.message });
  }
});

// Mark message as read
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ message: 'Invalid message ID format' });
    }

    const message = await Message.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await message.markAsRead();

    res.json({
      message: 'Message marked as read',
      data: message
    });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get unread messages
router.get('/unread/count', authenticate, async (req, res) => {
  try {
    const unreadMessages = await Message.getUnreadMessages(req.user.id);

    res.json({
      count: unreadMessages.length,
      messages: unreadMessages
    });
  } catch (error) {
    console.error('Get unread messages error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get messages by phone number
router.get('/phone/:phoneNumber', authenticate, async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    const { limit = 50 } = req.query;

    const messages = await Message.getByPhoneNumber(phoneNumber, req.user.id)
      .limit(parseInt(limit));

    res.json({
      phoneNumber,
      messages,
      count: messages.length
    });
  } catch (error) {
    console.error('Get messages by phone error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete message
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Validate ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ message: 'Invalid message ID format' });
    }

    const message = await Message.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await Message.findByIdAndDelete(req.params.id);

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
