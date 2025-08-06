import express from 'express';
import AutoReply from '../models/AutoReply.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all auto replies for the user
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      isActive,
      trigger,
      search,
      sortBy = 'priority',
      sortOrder = 'desc'
    } = req.query;

    const filter = { assignedTo: req.user.id };
    
    // Add filters
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (trigger) filter.trigger = trigger;
    
    // Add search
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { response: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const autoReplies = await AutoReply.find(filter)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('assignedTo', 'name email');

    const total = await AutoReply.countDocuments(filter);

    res.json({
      autoReplies,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: autoReplies.length,
        totalRecords: total
      }
    });
  } catch (error) {
    console.error('Get auto replies error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get auto reply statistics (MUST come before /:id route)
router.get('/stats/overview', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      totalAutoReplies,
      activeAutoReplies,
      inactiveAutoReplies,
      usedToday,
      totalUsage,
      mostUsedRules
    ] = await Promise.all([
      AutoReply.countDocuments({ assignedTo: userId }),
      AutoReply.countDocuments({ assignedTo: userId, isActive: true }),
      AutoReply.countDocuments({ assignedTo: userId, isActive: false }),
      AutoReply.countDocuments({ 
        assignedTo: userId, 
        lastUsedAt: { 
          $gte: new Date(new Date().setHours(0, 0, 0, 0)) 
        } 
      }),
      AutoReply.aggregate([
        { $match: { assignedTo: userId } },
        { $group: { _id: null, total: { $sum: '$usageCount' } } }
      ]),
      AutoReply.find({ assignedTo: userId })
        .sort({ usageCount: -1 })
        .limit(5)
        .select('name usageCount')
    ]);

    const stats = {
      totalAutoReplies,
      activeAutoReplies,
      inactiveAutoReplies,
      usedToday,
      totalUsage: totalUsage[0]?.total || 0,
      mostUsedRules,
      activeRate: totalAutoReplies > 0 ? 
        ((activeAutoReplies / totalAutoReplies) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get auto reply stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get auto reply statistics - simple stats endpoint
router.get('/stats', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      totalAutoReplies,
      activeAutoReplies,
      inactiveAutoReplies,
      usedToday,
      totalUsage,
      mostUsedRules
    ] = await Promise.all([
      AutoReply.countDocuments({ assignedTo: userId }),
      AutoReply.countDocuments({ assignedTo: userId, isActive: true }),
      AutoReply.countDocuments({ assignedTo: userId, isActive: false }),
      AutoReply.countDocuments({ 
        assignedTo: userId, 
        lastUsedAt: { 
          $gte: new Date(new Date().setHours(0, 0, 0, 0)) 
        } 
      }),
      AutoReply.aggregate([
        { $match: { assignedTo: userId } },
        { $group: { _id: null, total: { $sum: '$usageCount' } } }
      ]),
      AutoReply.find({ assignedTo: userId })
        .sort({ usageCount: -1 })
        .limit(5)
        .select('name usageCount')
    ]);

    const stats = {
      totalAutoReplies,
      activeAutoReplies,
      inactiveAutoReplies,
      usedToday,
      totalUsage: totalUsage[0]?.total || 0,
      mostUsedRules,
      activeRate: totalAutoReplies > 0 ? 
        ((activeAutoReplies / totalAutoReplies) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get auto reply stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get auto reply by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const autoReply = await AutoReply.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    }).populate('assignedTo', 'name email');

    if (!autoReply) {
      return res.status(404).json({ message: 'Auto reply not found' });
    }

    res.json(autoReply);
  } catch (error) {
    console.error('Get auto reply error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new auto reply
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      name,
      description,
      trigger,
      conditions,
      response,
      delay = 0,
      priority = 5,
      settings = {}
    } = req.body;

    if (!name || !trigger || !response) {
      return res.status(400).json({ 
        message: 'Name, trigger, and response are required' 
      });
    }

    const autoReply = new AutoReply({
      name,
      description,
      trigger,
      conditions: conditions || {},
      response,
      delay,
      priority,
      settings,
      assignedTo: req.user.id
    });

    await autoReply.save();
    await autoReply.populate('assignedTo', 'name email');

    res.status(201).json({
      message: 'Auto reply created successfully',
      autoReply
    });
  } catch (error) {
    console.error('Create auto reply error:', error);
    res.status(400).json({ message: 'Failed to create auto reply', error: error.message });
  }
});

// Update auto reply
router.put('/:id', authenticate, async (req, res) => {
  try {
    const {
      name,
      description,
      trigger,
      conditions,
      response,
      delay,
      priority,
      isActive,
      settings
    } = req.body;

    const autoReply = await AutoReply.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!autoReply) {
      return res.status(404).json({ message: 'Auto reply not found' });
    }

    // Update fields
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (trigger !== undefined) updateData.trigger = trigger;
    if (conditions !== undefined) updateData.conditions = conditions;
    if (response !== undefined) updateData.response = response;
    if (delay !== undefined) updateData.delay = delay;
    if (priority !== undefined) updateData.priority = priority;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (settings !== undefined) updateData.settings = { ...autoReply.settings, ...settings };

    const updatedAutoReply = await AutoReply.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('assignedTo', 'name email');

    res.json({
      message: 'Auto reply updated successfully',
      autoReply: updatedAutoReply
    });
  } catch (error) {
    console.error('Update auto reply error:', error);
    res.status(400).json({ message: 'Failed to update auto reply', error: error.message });
  }
});

// Delete auto reply
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const autoReply = await AutoReply.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!autoReply) {
      return res.status(404).json({ message: 'Auto reply not found' });
    }

    await AutoReply.findByIdAndDelete(req.params.id);

    res.json({ message: 'Auto reply deleted successfully' });
  } catch (error) {
    console.error('Delete auto reply error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Toggle auto reply status
router.patch('/:id/toggle', authenticate, async (req, res) => {
  try {
    const autoReply = await AutoReply.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!autoReply) {
      return res.status(404).json({ message: 'Auto reply not found' });
    }

    autoReply.isActive = !autoReply.isActive;
    await autoReply.save();

    res.json({
      message: `Auto reply ${autoReply.isActive ? 'activated' : 'deactivated'} successfully`,
      autoReply
    });
  } catch (error) {
    console.error('Toggle auto reply error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Test auto reply
router.post('/:id/test', authenticate, async (req, res) => {
  try {
    const { testMessage } = req.body;

    if (!testMessage) {
      return res.status(400).json({ message: 'Test message is required' });
    }

    const autoReply = await AutoReply.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!autoReply) {
      return res.status(404).json({ message: 'Auto reply not found' });
    }

    // Create a mock message object for testing
    const mockMessage = {
      content: testMessage,
      from: 'test_number',
      to: 'user_number',
      direction: 'inbound'
    };

    const shouldTrigger = autoReply.shouldTrigger(mockMessage, true);

    res.json({
      shouldTrigger,
      response: shouldTrigger ? autoReply.response : null,
      autoReply: {
        name: autoReply.name,
        trigger: autoReply.trigger,
        conditions: autoReply.conditions
      }
    });
  } catch (error) {
    console.error('Test auto reply error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get active auto replies (for processing incoming messages)
router.get('/active/list', authenticate, async (req, res) => {
  try {
    const autoReplies = await AutoReply.getActiveForUser(req.user.id);

    res.json({
      autoReplies,
      count: autoReplies.length
    });
  } catch (error) {
    console.error('Get active auto replies error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
