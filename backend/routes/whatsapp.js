import express from 'express';
import Message from '../models/Message.js';
import Lead from '../models/Lead.js';
import AutoReply from '../models/AutoReply.js';
import { authenticate } from '../middleware/auth.js';
import autoReplyService from '../services/autoReplyService.js';
import whatsappService from '../services/whatsappService.js';

const router = express.Router();

// WhatsApp webhook endpoint for receiving messages
router.post('/webhook', async (req, res) => {
  try {
    console.log('WhatsApp webhook received:', JSON.stringify(req.body, null, 2));

    const { entry } = req.body;

    if (!entry || !Array.isArray(entry)) {
      return res.status(200).json({ status: 'ok' });
    }

    for (const item of entry) {
      if (item.changes) {
        for (const change of item.changes) {
          if (change.value && change.value.messages) {
            await processIncomingMessages(change.value.messages, change.value.metadata);
          }
          
          if (change.value && change.value.statuses) {
            await processMessageStatuses(change.value.statuses);
          }
        }
      }
    }

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Process incoming messages
async function processIncomingMessages(messages, metadata) {
  for (const message of messages) {
    try {
      // Find user by WhatsApp phone number
      const User = (await import('../models/User.js')).default;
      const user = await User.findOne({ 
        'whatsappConfig.phoneNumber': metadata.phone_number_id,
        'whatsappConfig.isActive': true 
      });

      if (!user) {
        console.log('No user found for WhatsApp number:', metadata.phone_number_id);
        continue;
      }

      // Create conversation ID
      const conversationId = `${user._id}_${message.from}`;

      // Check if message already exists
      const existingMessage = await Message.findOne({ messageId: message.id });
      if (existingMessage) {
        console.log('Message already processed:', message.id);
        continue;
      }

      // Determine message content and type
      let content = '';
      let type = 'text';
      let media = null;

      if (message.text) {
        content = message.text.body;
        type = 'text';
      } else if (message.image) {
        content = message.image.caption || '[Image]';
        type = 'image';
        media = {
          url: message.image.url,
          mimeType: message.image.mime_type,
          caption: message.image.caption
        };
      } else if (message.audio) {
        content = '[Audio message]';
        type = 'audio';
        media = {
          url: message.audio.url,
          mimeType: message.audio.mime_type
        };
      } else if (message.video) {
        content = message.video.caption || '[Video]';
        type = 'video';
        media = {
          url: message.video.url,
          mimeType: message.video.mime_type,
          caption: message.video.caption
        };
      } else if (message.document) {
        content = `[Document: ${message.document.filename || 'Unknown'}]`;
        type = 'document';
        media = {
          url: message.document.url,
          mimeType: message.document.mime_type,
          filename: message.document.filename
        };
      }

      // Create message record
      const newMessage = new Message({
        conversationId,
        from: message.from,
        to: metadata.phone_number_id,
        content,
        type,
        direction: 'inbound',
        status: 'delivered',
        messageId: message.id,
        whatsappData: {
          wa_id: message.from,
          profile_name: message.profile?.name,
          timestamp: message.timestamp,
          type: message.type,
          context: message.context
        },
        media,
        assignedTo: user._id
      });

      await newMessage.save();

      // Check if this is the first message from this contact
      const previousMessages = await Message.countDocuments({
        from: message.from,
        assignedTo: user._id
      });

      const isFirstMessage = previousMessages <= 1;

      // Process auto-replies
      try {
        await autoReplyService.processIncomingMessage({
          from: entry.changes[0].value.messages[0].from,
          text: entry.changes[0].value.messages[0].text?.body || '',
          timestamp: entry.changes[0].value.messages[0].timestamp
        }, user._id);
      } catch (autoReplyError) {
        console.error('Auto-reply processing failed:', autoReplyError);
        // Continue processing even if auto-reply fails
      }

      console.log('Message processed successfully:', message.id);
    } catch (error) {
      console.error('Error processing message:', error);
    }
  }
}

// Process message status updates
async function processMessageStatuses(statuses) {
  for (const status of statuses) {
    try {
      const message = await Message.findOne({ messageId: status.id });
      
      if (message) {
        message.status = status.status;
        
        if (status.status === 'delivered') {
          message.deliveredAt = new Date(parseInt(status.timestamp) * 1000);
        } else if (status.status === 'read') {
          message.readAt = new Date(parseInt(status.timestamp) * 1000);
        }
        
        await message.save();
        console.log('Message status updated:', status.id, status.status);
      }
    } catch (error) {
      console.error('Error updating message status:', error);
    }
  }
}

// WhatsApp webhook verification
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'your_verify_token';

  if (mode && token) {
    if (mode === 'subscribe' && token === verifyToken) {
      console.log('WhatsApp webhook verified');
      res.status(200).send(challenge);
    } else {
      console.log('WhatsApp webhook verification failed');
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
});

// Send message via WhatsApp Business API
router.post('/send', authenticate, async (req, res) => {
  try {
    const { to, message, type = 'text' } = req.body;

    if (!to || !message) {
      return res.status(400).json({ message: 'Recipient and message are required' });
    }

    // Here you would integrate with WhatsApp Business API
    // For now, we'll just create a message record
    
    const conversationId = `${req.user.id}_${to}`;
    
    const newMessage = new Message({
      conversationId,
      from: req.user.whatsappConfig?.phoneNumber || 'system',
      to,
      content: message,
      type,
      direction: 'outbound',
      status: 'sent',
      assignedTo: req.user.id
    });

    await newMessage.save();

    res.json({
      message: 'Message sent successfully',
      data: newMessage
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Failed to send message', error: error.message });
  }
});

// Alternative endpoint for sending messages (matching frontend expectations)
router.post('/send-message', authenticate, async (req, res) => {
  try {
    const { to, message, type = 'text', leadId, mediaUrl, caption, templateName, templateLanguage, templateParameters } = req.body;

    if (!to || (!message && !templateName)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Recipient phone number and message content (or template name) are required' 
      });
    }

    let result;
    let messageContent = message;
    let messageType = type;

    try {
      // Send message via WhatsApp Business API
      if (templateName) {
        // Send template message
        result = await whatsappService.sendTemplateMessage(
          req.user.id, 
          to, 
          templateName, 
          templateLanguage || 'en', 
          templateParameters || []
        );
        messageContent = `Template: ${templateName}`;
        messageType = 'template';
      } else if (type === 'text') {
        // Send text message
        result = await whatsappService.sendTextMessage(req.user.id, to, message, {
          previewUrl: req.body.previewUrl
        });
      } else if (['image', 'document', 'video', 'audio'].includes(type)) {
        // Send media message
        if (!mediaUrl) {
          return res.status(400).json({
            success: false,
            message: 'Media URL is required for media messages'
          });
        }
        result = await whatsappService.sendMediaMessage(
          req.user.id, 
          to, 
          type, 
          mediaUrl, 
          caption || message
        );
        messageContent = caption || message || `[${type.toUpperCase()}]`;
      } else {
        throw new Error(`Unsupported message type: ${type}`);
      }

      // Save message to database
      const messageData = {
        from: result.businessPhone || 'system',
        to: result.to,
        content: messageContent,
        type: messageType,
        direction: 'outbound',
        status: 'sent',
        leadId: leadId || null,
        whatsappId: result.whatsappId,
        messageId: result.messageId
      };

      const savedMessage = await whatsappService.saveMessage(req.user.id, messageData);

      // If leadId is provided, update the lead's last contact info
      if (leadId) {
        try {
          await Lead.findByIdAndUpdate(leadId, {
            lastContactDate: new Date(),
            lastContactMethod: 'whatsapp',
            $push: {
              notes: {
                content: `WhatsApp message sent: ${messageContent.substring(0, 100)}${messageContent.length > 100 ? '...' : ''}`,
                addedBy: req.user.id,
                timestamp: new Date()
              }
            }
          });
        } catch (leadError) {
          console.warn('Failed to update lead:', leadError);
        }
      }

      res.json({
        success: true,
        message: 'Message sent successfully via WhatsApp',
        data: {
          messageId: savedMessage._id,
          whatsappMessageId: result.messageId,
          whatsappId: result.whatsappId,
          to: result.to,
          content: messageContent,
          type: messageType,
          status: 'sent',
          timestamp: savedMessage.timestamp
        }
      });

    } catch (whatsappError) {
      console.error('WhatsApp API error:', whatsappError);
      
      // Still create a message record with failed status
      try {
        const messageData = {
          from: 'system',
          to: to,
          content: messageContent || message,
          type: messageType,
          direction: 'outbound',
          status: 'failed',
          leadId: leadId || null,
          error: whatsappError.message
        };

        await whatsappService.saveMessage(req.user.id, messageData);
      } catch (saveError) {
        console.error('Failed to save failed message:', saveError);
      }

      return res.status(400).json({
        success: false,
        message: whatsappError.message,
        error: 'WhatsApp API error'
      });
    }

  } catch (error) {
    console.error('Send WhatsApp message error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send WhatsApp message', 
      error: error.message 
    });
  }
});

// Get WhatsApp configuration status
router.get('/config', authenticate, async (req, res) => {
  try {
    const User = (await import('../models/User.js')).default;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      whatsappConfig: {
        isConfigured: !!(user.whatsappConfig?.apiKey && user.whatsappConfig?.phoneNumber),
        isActive: user.whatsappConfig?.isActive || false,
        phoneNumber: user.whatsappConfig?.phoneNumber || null
      }
    });
  } catch (error) {
    console.error('Get WhatsApp config error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update WhatsApp configuration
router.put('/config', authenticate, async (req, res) => {
  try {
    const { apiKey, phoneNumber, isActive } = req.body;

    const User = (await import('../models/User.js')).default;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update WhatsApp configuration
    if (apiKey !== undefined) user.whatsappConfig.apiKey = apiKey;
    if (phoneNumber !== undefined) user.whatsappConfig.phoneNumber = phoneNumber;
    if (isActive !== undefined) user.whatsappConfig.isActive = isActive;

    await user.save();

    res.json({
      message: 'WhatsApp configuration updated successfully',
      whatsappConfig: {
        isConfigured: !!(user.whatsappConfig.apiKey && user.whatsappConfig.phoneNumber),
        isActive: user.whatsappConfig.isActive,
        phoneNumber: user.whatsappConfig.phoneNumber
      }
    });
  } catch (error) {
    console.error('Update WhatsApp config error:', error);
    res.status(400).json({ message: 'Failed to update configuration', error: error.message });
  }
});

// Test WhatsApp connection
router.post('/test-connection', authenticate, async (req, res) => {
  try {
    // Use the WhatsApp service to test the connection
    const connectionResult = await whatsappService.testConnection(req.user.id);

    res.json({
      success: true,
      message: 'WhatsApp connection test successful',
      data: connectionResult
    });

  } catch (error) {
    console.error('WhatsApp connection test error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      error: 'Connection test failed'
    });
  }
});

// Get WhatsApp message templates
router.get('/templates', authenticate, async (req, res) => {
  try {
    const templates = await whatsappService.getMessageTemplates(req.user.id);
    
    res.json({
      success: true,
      message: 'Templates retrieved successfully',
      data: templates.templates
    });

  } catch (error) {
    console.error('Error fetching WhatsApp templates:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: 'Failed to fetch templates'
    });
  }
});

// Send template message
router.post('/send-template', authenticate, async (req, res) => {
  try {
    const { to, templateName, templateLanguage = 'en', parameters = [], leadId } = req.body;

    if (!to || !templateName) {
      return res.status(400).json({
        success: false,
        message: 'Recipient phone number and template name are required'
      });
    }

    const result = await whatsappService.sendTemplateMessage(
      req.user.id,
      to,
      templateName,
      templateLanguage,
      parameters
    );

    // Save message to database
    const messageData = {
      from: result.businessPhone || 'system',
      to: result.to,
      content: `Template: ${templateName}`,
      type: 'template',
      direction: 'outbound',
      status: 'sent',
      leadId: leadId || null,
      whatsappId: result.whatsappId,
      messageId: result.messageId
    };

    const savedMessage = await whatsappService.saveMessage(req.user.id, messageData);

    res.json({
      success: true,
      message: 'Template message sent successfully',
      data: {
        messageId: savedMessage._id,
        whatsappMessageId: result.messageId,
        whatsappId: result.whatsappId,
        to: result.to,
        templateName: result.templateName,
        status: 'sent',
        timestamp: savedMessage.timestamp
      }
    });

  } catch (error) {
    console.error('Error sending WhatsApp template message:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: 'Failed to send template message'
    });
  }
});

// Send media message
router.post('/send-media', authenticate, async (req, res) => {
  try {
    const { to, mediaType, mediaUrl, caption = '', filename = '', leadId } = req.body;

    if (!to || !mediaType || !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Recipient phone number, media type, and media URL are required'
      });
    }

    if (!['image', 'document', 'video', 'audio'].includes(mediaType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid media type. Supported types: image, document, video, audio'
      });
    }

    const result = await whatsappService.sendMediaMessage(
      req.user.id,
      to,
      mediaType,
      mediaUrl,
      caption,
      filename
    );

    // Save message to database
    const messageData = {
      from: result.businessPhone || 'system',
      to: result.to,
      content: caption || `[${mediaType.toUpperCase()}]`,
      type: mediaType,
      direction: 'outbound',
      status: 'sent',
      leadId: leadId || null,
      whatsappId: result.whatsappId,
      messageId: result.messageId,
      media: {
        url: mediaUrl,
        type: mediaType,
        caption,
        filename
      }
    };

    const savedMessage = await whatsappService.saveMessage(req.user.id, messageData);

    res.json({
      success: true,
      message: 'Media message sent successfully',
      data: {
        messageId: savedMessage._id,
        whatsappMessageId: result.messageId,
        whatsappId: result.whatsappId,
        to: result.to,
        mediaType: result.mediaType,
        mediaUrl: result.mediaUrl,
        status: 'sent',
        timestamp: savedMessage.timestamp
      }
    });

  } catch (error) {
    console.error('Error sending WhatsApp media message:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: 'Failed to send media message'
    });
  }
});

// Mark message as read
router.post('/mark-read', authenticate, async (req, res) => {
  try {
    const { messageId } = req.body;

    if (!messageId) {
      return res.status(400).json({
        success: false,
        message: 'WhatsApp message ID is required'
      });
    }

    await whatsappService.markMessageAsRead(req.user.id, messageId);

    res.json({
      success: true,
      message: 'Message marked as read successfully'
    });

  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: 'Failed to mark message as read'
    });
  }
});

// Debug endpoint to check WhatsApp configuration
router.get('/debug-config', authenticate, async (req, res) => {
  try {
    const User = (await import('../models/User.js')).default;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const debugInfo = {
      userId: user._id,
      whatsappConfig: {
        exists: !!user.whatsappConfig,
        apiKey: !!user.whatsappConfig?.apiKey,
        phoneNumber: user.whatsappConfig?.phoneNumber || null,
        phoneNumberId: user.whatsappConfig?.phoneNumberId || null,
        webhookUrl: user.whatsappConfig?.webhookUrl || null,
        verifyToken: !!user.whatsappConfig?.verifyToken,
        isActive: user.whatsappConfig?.isActive,
        isConnected: user.whatsappConfig?.isConnected,
        lastConnectionTest: user.whatsappConfig?.lastConnectionTest
      },
      legacyFields: {
        whatsappAccessToken: !!user.whatsappAccessToken,
        whatsappPhoneNumberId: user.whatsappPhoneNumberId || null,
        whatsappWebhookUrl: user.whatsappWebhookUrl || null
      }
    };

    res.json({
      success: true,
      message: 'WhatsApp configuration debug info',
      data: debugInfo
    });

  } catch (error) {
    console.error('Error getting debug config:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: 'Failed to get debug config'
    });
  }
});

export default router;
