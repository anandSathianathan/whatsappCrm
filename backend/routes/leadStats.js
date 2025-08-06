import express from 'express';
import { authenticate } from '../middleware/auth.js';
import Lead from '../models/Lead.js';
import Message from '../models/Message.js';

const router = express.Router();

// Get lead statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get total leads count
    const totalLeads = await Lead.countDocuments({ userId });
    
    // Get active leads count (not converted or lost)
    const activeLeads = await Lead.countDocuments({
      userId,
      status: { $nin: ['converted', 'lost'] }
    });
    
    // Get leads by status
    const leadsByStatus = await Lead.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get leads by priority
    const leadsByPriority = await Lead.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get leads by source
    const leadsBySource = await Lead.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Get recent leads trend (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentLeadsTrend = await Lead.aggregate([
      {
        $match: {
          userId,
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt'
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } }
    ]);
    
    res.json({
      success: true,
      totalLeads,
      activeLeads,
      leadsByStatus,
      leadsByPriority,
      leadsBySource,
      recentLeadsTrend
    });
  } catch (error) {
    console.error('Error fetching lead stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lead statistics',
      error: error.message
    });
  }
});

// Get leads with message filter
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      source,
      search,
      hasMessages,
      sort = '-createdAt'
    } = req.query;

    // Build filter
    const filter = { userId };
    
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (source) filter.source = source;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { whatsappNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Handle hasMessages filter
    let leadIds = null;
    if (hasMessages === 'true') {
      const leadsWithMessages = await Message.distinct('leadId', { userId });
      leadIds = leadsWithMessages;
      filter._id = { $in: leadIds };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const leads = await Lead.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Add additional data for each lead
    const enrichedLeads = await Promise.all(
      leads.map(async (lead) => {
        // Get message count
        const messageCount = await Message.countDocuments({
          userId,
          leadId: lead._id
        });

        // Get last message
        const lastMessage = await Message.findOne({
          userId,
          leadId: lead._id
        }).sort({ timestamp: -1 }).lean();

        // Get unread count (assuming inbound messages without read status)
        const unreadCount = await Message.countDocuments({
          userId,
          leadId: lead._id,
          direction: 'inbound',
          status: { $ne: 'read' }
        });

        return {
          ...lead,
          messageCount,
          lastMessage: lastMessage?.content?.text || null,
          unreadCount
        };
      })
    );

    const total = await Lead.countDocuments(filter);
    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      success: true,
      leads: enrichedLeads,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalCount: total,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads',
      error: error.message
    });
  }
});

export default router;
