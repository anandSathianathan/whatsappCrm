import AutoReply from '../models/AutoReply.js';
import Message from '../models/Message.js';
import Lead from '../models/Lead.js';
import User from '../models/User.js';
import axios from 'axios';

class AutoReplyService {
  /**
   * Process incoming message and trigger auto-replies if applicable
   * @param {Object} messageData - The incoming message data
   * @param {String} userId - The user ID who owns the WhatsApp number
   */
  async processIncomingMessage(messageData, userId) {
    try {
      const { from, text, timestamp } = messageData;
      
      // Find or create lead
      const lead = await this.findOrCreateLead(from, userId);
      
      // Save incoming message
      const message = await this.saveIncomingMessage({
        userId,
        leadId: lead._id,
        from,
        text,
        timestamp: new Date(timestamp * 1000) // Convert Unix timestamp
      });

      // Check if this is the first message from this lead
      const messageCount = await Message.countDocuments({
        userId,
        leadId: lead._id,
        direction: 'inbound'
      });
      
      const isFirstMessage = messageCount === 1;

      // Find applicable auto-replies
      const applicableReplies = await this.findApplicableAutoReplies(
        userId,
        text,
        isFirstMessage,
        lead,
        new Date()
      );

      // Send auto-replies
      for (const autoReply of applicableReplies) {
        await this.sendAutoReply(autoReply, lead, userId);
      }

      return { success: true, lead, message };
    } catch (error) {
      console.error('Error processing incoming message:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Find or create a lead for the given phone number
   */
  async findOrCreateLead(phoneNumber, userId) {
    let lead = await Lead.findOne({
      userId,
      whatsappNumber: phoneNumber
    });

    if (!lead) {
      lead = new Lead({
        userId,
        whatsappNumber: phoneNumber,
        status: 'new',
        priority: 'medium',
        source: 'whatsapp',
        firstContactAt: new Date(),
        lastMessageAt: new Date()
      });
      await lead.save();
    }

    return lead;
  }

  /**
   * Save incoming message to database
   */
  async saveIncomingMessage({ userId, leadId, from, text, timestamp }) {
    const message = new Message({
      userId,
      leadId,
      whatsappMessageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      direction: 'inbound',
      content: {
        text: text || ''
      },
      status: 'delivered',
      timestamp
    });

    await message.save();

    // Update lead's last message info
    const lead = await Lead.findById(leadId);
    await lead.updateMessageInfo(message);

    return message;
  }

  /**
   * Find auto-replies that should be triggered for this message
   */
  async findApplicableAutoReplies(userId, messageText, isFirstMessage, lead, currentTime) {
    try {
      // Get all active auto-replies for this user, sorted by priority
      const autoReplies = await AutoReply.find({
        userId,
        isActive: true
      }).sort({ priority: 1 });

      const applicableReplies = [];

      for (const autoReply of autoReplies) {
        // Check if this auto-reply matches the current conditions
        if (await this.shouldTriggerAutoReply(autoReply, messageText, isFirstMessage, lead, currentTime)) {
          applicableReplies.push(autoReply);
          
          // For most trigger types, only use the first matching reply
          // Exception: fallback replies can stack with others
          if (autoReply.triggerType !== 'fallback') {
            break;
          }
        }
      }

      // If no specific replies triggered and we have fallback replies, use them
      if (applicableReplies.length === 0) {
        const fallbackReplies = autoReplies.filter(ar => ar.triggerType === 'fallback');
        if (fallbackReplies.length > 0) {
          applicableReplies.push(fallbackReplies[0]); // Use highest priority fallback
        }
      }

      return applicableReplies;
    } catch (error) {
      console.error('Error finding applicable auto-replies:', error);
      return [];
    }
  }

  /**
   * Check if an auto-reply should be triggered
   */
  async shouldTriggerAutoReply(autoReply, messageText, isFirstMessage, lead, currentTime) {
    try {
      // Check basic trigger conditions
      if (!autoReply.matchesTrigger(messageText, isFirstMessage, currentTime)) {
        return false;
      }

      // Check additional conditions
      if (autoReply.conditions.onlyNewLeads && lead.status !== 'new') {
        return false;
      }

      // Check max uses per lead
      if (autoReply.conditions.maxUsesPerLead) {
        const usageCount = await Message.countDocuments({
          leadId: lead._id,
          autoReplyTriggerId: autoReply._id,
          isAutoReply: true
        });

        if (usageCount >= autoReply.conditions.maxUsesPerLead) {
          return false;
        }
      }

      // Check if this auto-reply was recently used for this lead (prevent spam)
      const recentUsage = await Message.findOne({
        leadId: lead._id,
        autoReplyTriggerId: autoReply._id,
        isAutoReply: true,
        timestamp: {
          $gte: new Date(Date.now() - 60000) // Within last minute
        }
      });

      if (recentUsage) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking auto-reply conditions:', error);
      return false;
    }
  }

  /**
   * Send an auto-reply message
   */
  async sendAutoReply(autoReply, lead, userId) {
    try {
      // Add delay if specified
      if (autoReply.conditions.delaySeconds > 0) {
        await this.delay(autoReply.conditions.delaySeconds * 1000);
      }

      // Get user's WhatsApp credentials
      const user = await User.findById(userId);
      if (!user.whatsappAccessToken || !user.whatsappPhoneNumberId) {
        console.error('WhatsApp credentials not configured for user:', userId);
        return false;
      }

      // Send message via WhatsApp Cloud API
      const sent = await this.sendWhatsAppMessage(
        user.whatsappAccessToken,
        user.whatsappPhoneNumberId,
        lead.whatsappNumber,
        autoReply.response
      );

      if (sent.success) {
        // Save outgoing message to database
        const message = new Message({
          userId,
          leadId: lead._id,
          whatsappMessageId: sent.messageId,
          direction: 'outbound',
          content: {
            text: autoReply.response
          },
          status: 'sent',
          isAutoReply: true,
          autoReplyTriggerId: autoReply._id,
          timestamp: new Date()
        });

        await message.save();

        // Update auto-reply usage statistics
        await autoReply.incrementUsage();

        // Update lead's last message info
        await lead.updateMessageInfo(message);

        console.log(`Auto-reply sent to ${lead.whatsappNumber}: ${autoReply.name}`);
        return true;
      } else {
        console.error('Failed to send auto-reply:', sent.error);
        return false;
      }
    } catch (error) {
      console.error('Error sending auto-reply:', error);
      return false;
    }
  }

  /**
   * Send message via WhatsApp Cloud API
   */
  async sendWhatsAppMessage(accessToken, phoneNumberId, to, text) {
    try {
      const url = `https://graph.facebook.com/v17.0/${phoneNumberId}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        to: to.replace('+', ''),
        type: 'text',
        text: {
          body: text
        }
      };

      const response = await axios.post(url, payload, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.messages && response.data.messages[0]) {
        return {
          success: true,
          messageId: response.data.messages[0].id
        };
      } else {
        return {
          success: false,
          error: 'No message ID returned from WhatsApp API'
        };
      }
    } catch (error) {
      console.error('WhatsApp API error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  /**
   * Utility function to add delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Test auto-reply matching (for development/testing)
   */
  async testAutoReply(autoReplyId, testMessage, testConditions = {}) {
    try {
      const autoReply = await AutoReply.findById(autoReplyId);
      if (!autoReply) {
        return { success: false, error: 'Auto-reply not found' };
      }

      const {
        isFirstMessage = false,
        currentTime = new Date(),
        leadStatus = 'new'
      } = testConditions;

      // Create a mock lead for testing
      const mockLead = {
        status: leadStatus,
        _id: 'test_lead_id'
      };

      const shouldTrigger = await this.shouldTriggerAutoReply(
        autoReply,
        testMessage,
        isFirstMessage,
        mockLead,
        currentTime
      );

      return {
        success: true,
        shouldTrigger,
        autoReply: {
          name: autoReply.name,
          triggerType: autoReply.triggerType,
          response: autoReply.response
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get auto-reply statistics
   */
  async getAutoReplyStats(userId, startDate, endDate) {
    try {
      const matchStage = {
        userId,
        isAutoReply: true
      };

      if (startDate && endDate) {
        matchStage.timestamp = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      const stats = await Message.aggregate([
        { $match: matchStage },
        {
          $lookup: {
            from: 'autoreplies',
            localField: 'autoReplyTriggerId',
            foreignField: '_id',
            as: 'autoReply'
          }
        },
        { $unwind: '$autoReply' },
        {
          $group: {
            _id: {
              autoReplyId: '$autoReplyTriggerId',
              autoReplyName: '$autoReply.name',
              triggerType: '$autoReply.triggerType'
            },
            count: { $sum: 1 },
            lastUsed: { $max: '$timestamp' }
          }
        },
        {
          $project: {
            autoReplyId: '$_id.autoReplyId',
            autoReplyName: '$_id.autoReplyName',
            triggerType: '$_id.triggerType',
            usageCount: '$count',
            lastUsed: '$lastUsed',
            _id: 0
          }
        },
        { $sort: { usageCount: -1 } }
      ]);

      const totalAutoReplies = await Message.countDocuments(matchStage);

      return {
        success: true,
        totalAutoReplies,
        autoReplyBreakdown: stats
      };
    } catch (error) {
      console.error('Error getting auto-reply stats:', error);
      return { success: false, error: error.message };
    }
  }
}

export default new AutoReplyService();
