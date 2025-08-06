import express from 'express';
import Lead from '../models/Lead.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all leads
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      source, 
      priority, 
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = { assignedTo: req.user.id, isActive: true };
    
    // Add filters
    if (status) filter.status = status;
    if (source) filter.source = source;
    if (priority) filter.priority = priority;
    
    // Add search
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const leads = await Lead.find(filter)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('assignedTo', 'name email');

    const total = await Lead.countDocuments(filter);

    res.json({
      leads,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: leads.length,
        totalRecords: total
      }
    });
  } catch (error) {
    console.error('Get leads error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get lead statistics (MUST come before /:id route)
router.get('/stats/overview', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      todayLeads,
      hotLeads
    ] = await Promise.all([
      Lead.countDocuments({ assignedTo: userId, isActive: true }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        status: 'new' 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        status: 'qualified' 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        status: 'converted' 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        createdAt: { $gte: today } 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        priority: 'high' 
      })
    ]);

    const stats = {
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      todayLeads,
      hotLeads,
      conversionRate: totalLeads > 0 ? 
        ((convertedLeads / totalLeads) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get lead stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get lead statistics - simple stats endpoint
router.get('/stats', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      todayLeads,
      hotLeads
    ] = await Promise.all([
      Lead.countDocuments({ assignedTo: userId, isActive: true }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        status: 'new' 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        status: 'qualified' 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        status: 'converted' 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        createdAt: { $gte: today } 
      }),
      Lead.countDocuments({ 
        assignedTo: userId, 
        isActive: true, 
        priority: 'high' 
      })
    ]);

    const stats = {
      totalLeads,
      newLeads,
      qualifiedLeads,
      convertedLeads,
      todayLeads,
      hotLeads,
      conversionRate: totalLeads > 0 ? 
        ((convertedLeads / totalLeads) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get lead stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get lead by ID
router.put('/:id', authenticate, async (req, res) => {
  try {
    const lead = await Lead.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    }).populate('assignedTo', 'name email');

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const { name, phone, email, company, position, value, currency, status, source, priority, tags, nextFollowUp, customFields } = req.body;

    Object.assign(lead, {
      name,
      phone,
      email,
      company,
      position,
      value,
      currency,
      status,
      source,
      priority,
      tags,
      nextFollowUp,
      customFields
    });

    await lead.save();

    res.json(lead);
  } catch (error) {
    console.error('Get lead error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const lead = await Lead.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Update fields
    const updateData = {};
    for (const key in req.body) {
      if (req.body[key] !== undefined) {
        updateData[key] = req.body[key];
      }
    }

    Object.assign(lead, updateData);
    
    await lead.save();
    await lead.populate('assignedTo', 'name email');

    res.json({
      message: 'Lead updated successfully',
      lead
    });
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(400).json({ message: 'Failed to update lead', error: error.message });
  }
});


// Create new lead
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      name,
      whatsappNumber,
      email,
      company,
      position,
      value,
      currency,
      source,
      priority,
      tags,
      notes,
      nextFollowUp,
      customFields
    } = req.body;

    // Check if lead with same whatsappNumber already exists
    const existingLead = await Lead.findOne({ 
      whatsappNumber: whatsappNumber, 
      assignedTo: req.user.id,
      isActive: true 
    });

    if (existingLead) {
      return res.status(400).json({ message: 'Lead with this WhatsApp number already exists' });
    }

    const lead = new Lead({
      name,
      phone: whatsappNumber, // Keep for backward compatibility
      whatsappNumber,
      email,
      company,
      position,
      value: value || 0,
      currency: currency || 'INR',
      source: source || 'whatsapp',
      priority: priority || 'medium',
      tags: tags || [],
      assignedTo: req.user.id,
      customFields: customFields || {},
      nextFollowUp
    });

    // Add initial note if provided
    if (notes) {
      lead.notes.push({
        content: notes,
        addedBy: req.user.id
      });
    }

    await lead.save();
    await lead.populate('assignedTo', 'name email');

    res.status(201).json({
      message: 'Lead created successfully',
      lead
    });
  } catch (error) {
    console.error('Create lead error:', error);
    res.status(400).json({ message: 'Failed to create lead', error: error.message });
  }
});

// Delete lead (soft delete)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const lead = await Lead.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    lead.isActive = false;
    await lead.save();

    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add note to lead
router.post('/:id/notes', authenticate, async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Note content is required' });
    }

    const lead = await Lead.findOne({ 
      _id: req.params.id, 
      assignedTo: req.user.id 
    });

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    lead.notes.push({
      content: content.trim(),
      addedBy: req.user.id
    });

    await lead.save();
    await lead.populate('assignedTo', 'name email');
    await lead.populate('notes.addedBy', 'name email');

    res.json({
      message: 'Note added successfully',
      lead
    });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(400).json({ message: 'Failed to add note', error: error.message });
  }
});

// Get leads by status
router.get('/status/:status', authenticate, async (req, res) => {
  try {
    const { status } = req.params;
    const { limit = 50 } = req.query;

    const leads = await Lead.getByStatus(status, req.user.id)
      .limit(parseInt(limit));

    res.json({ leads, count: leads.length });
  } catch (error) {
    console.error('Get leads by status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get leads requiring follow-up
router.get('/follow-up/due', authenticate, async (req, res) => {
  try {
    const leads = await Lead.getFollowUpDue(req.user.id);

    res.json({ leads, count: leads.length });
  } catch (error) {
    console.error('Get follow-up leads error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
