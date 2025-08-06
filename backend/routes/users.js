import express from 'express';
import User from '../models/User.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search,
      role,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    
    // Add filters
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    
    // Add search
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { businessName: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const users = await User.find(filter)
      .select('-password')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('subscription');

    const total = await User.countDocuments(filter);

    res.json({
      users,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: users.length,
        totalRecords: total
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user statistics (admin only) - MUST come before /:id route
router.get('/stats/overview', authenticate, requireAdmin, async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalAdmins,
      newUsersToday,
      verifiedUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ 
        createdAt: { 
          $gte: new Date(new Date().setHours(0, 0, 0, 0)) 
        } 
      }),
      User.countDocuments({ emailVerified: true })
    ]);

    const stats = {
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalAdmins,
      newUsersToday,
      verifiedUsers,
      userGrowthRate: totalUsers > 0 ? 
        ((newUsersToday / totalUsers) * 100).toFixed(2) : 0
    };

    res.json(stats);
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get current user profile (authenticated users)
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('subscription');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update current user profile (authenticated users)
router.patch('/profile', authenticate, async (req, res) => {
  try {
    const {
      name,
      businessName,
      businessDescription,
      timezone,
      notificationSettings
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update basic fields
    if (name !== undefined) user.name = name;
    if (businessName !== undefined) user.businessName = businessName;
    if (businessDescription !== undefined) user.businessDescription = businessDescription;
    
    // Update settings
    if (timezone !== undefined) {
      user.settings.timezone = timezone;
    }
    
    if (notificationSettings !== undefined) {
      user.settings.notifications = {
        ...user.settings.notifications,
        ...notificationSettings
      };
    }

    await user.save();

    // Return updated user without password
    const updatedUser = await User.findById(user._id)
      .select('-password')
      .populate('subscription');

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(400).json({ message: 'Failed to update profile', error: error.message });
  }
});

// Search users (admin only) - MUST come before /:id route
router.get('/search/:query', authenticate, requireAdmin, async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;

    const searchRegex = new RegExp(query, 'i');
    
    const users = await User.find({
      $or: [
        { name: searchRegex },
        { email: searchRegex },
        { businessName: searchRegex },
        { phone: searchRegex }
      ]
    })
    .select('-password')
    .limit(parseInt(limit))
    .sort({ createdAt: -1 });

    res.json({
      users,
      count: users.length,
      query
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user by ID (admin only)
router.get('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('subscription');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update user (admin only)
router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      email,
      businessName,
      phone,
      role,
      isActive,
      whatsappConfig,
      settings
    } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (businessName !== undefined) updateData.businessName = businessName;
    if (phone !== undefined) updateData.phone = phone;
    if (role !== undefined) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (whatsappConfig !== undefined) updateData.whatsappConfig = whatsappConfig;
    if (settings !== undefined) updateData.settings = settings;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password').populate('subscription');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(400).json({ message: 'Failed to update user', error: error.message });
  }
});

// Delete user (admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Soft delete - set isActive to false
    user.isActive = false;
    await user.save();

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update WhatsApp configuration for current user
router.patch('/whatsapp-config', authenticate, async (req, res) => {
  try {
    const { 
      apiKey, 
      phoneNumber, 
      isActive, 
      webhookUrl, 
      verifyToken,
      whatsappPhoneNumberId,
      whatsappAccessToken,
      whatsappWebhookUrl
    } = req.body;

    const updateData = {};
    
    // Handle API Key / Access Token
    if (apiKey !== undefined) updateData['whatsappConfig.apiKey'] = apiKey;
    if (whatsappAccessToken !== undefined) updateData['whatsappConfig.apiKey'] = whatsappAccessToken;
    
    // Handle Phone Number (actual business phone number)
    if (phoneNumber !== undefined) updateData['whatsappConfig.phoneNumber'] = phoneNumber;
    
    // Handle Phone Number ID (WhatsApp Business Account Phone Number ID)
    if (whatsappPhoneNumberId !== undefined) updateData['whatsappConfig.phoneNumberId'] = whatsappPhoneNumberId;
    
    // Handle Active Status
    if (isActive !== undefined) updateData['whatsappConfig.isActive'] = isActive;
    
    // Handle Webhook URLs
    if (webhookUrl !== undefined) updateData['whatsappConfig.webhookUrl'] = webhookUrl;
    if (whatsappWebhookUrl !== undefined) updateData['whatsappConfig.webhookUrl'] = whatsappWebhookUrl;
    
    // Handle Verify Token
    if (verifyToken !== undefined) updateData['whatsappConfig.verifyToken'] = verifyToken;

    // Also update the old field names for backward compatibility
    if (whatsappPhoneNumberId !== undefined) updateData['whatsappPhoneNumberId'] = whatsappPhoneNumberId;
    if (whatsappAccessToken !== undefined) updateData['whatsappAccessToken'] = whatsappAccessToken;
    if (whatsappWebhookUrl !== undefined) updateData['whatsappWebhookUrl'] = whatsappWebhookUrl;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'WhatsApp configuration updated successfully',
      whatsappConfig: user.whatsappConfig,
      // Also return the old field names for frontend compatibility
      whatsappPhoneNumberId: user.whatsappPhoneNumberId,
      whatsappAccessToken: user.whatsappAccessToken,
      whatsappWebhookUrl: user.whatsappWebhookUrl
    });
  } catch (error) {
    console.error('Update WhatsApp config error:', error);
    res.status(400).json({ message: 'Failed to update WhatsApp configuration', error: error.message });
  }
});

// Update WhatsApp configuration
router.put('/:id/whatsapp-config', authenticate, async (req, res) => {
  try {
    const { apiKey, phoneNumber, isActive } = req.body;

    // Users can only update their own WhatsApp config, unless they're admin
    if (req.params.id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updateData = {};
    if (apiKey !== undefined) updateData['whatsappConfig.apiKey'] = apiKey;
    if (phoneNumber !== undefined) updateData['whatsappConfig.phoneNumber'] = phoneNumber;
    if (isActive !== undefined) updateData['whatsappConfig.isActive'] = isActive;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'WhatsApp configuration updated successfully',
      whatsappConfig: user.whatsappConfig
    });
  } catch (error) {
    console.error('Update WhatsApp config error:', error);
    res.status(400).json({ message: 'Failed to update WhatsApp configuration', error: error.message });
  }
});

export default router;
