import axios from 'axios';
import User from '../models/User.js';
import Message from '../models/Message.js';

class WhatsAppService {
  constructor() {
    this.baseURL = 'https://graph.facebook.com/v18.0';
  }

  /**
   * Get user's WhatsApp configuration
   */
  async getUserConfig(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const config = user.whatsappConfig || {};
      const accessToken = config.apiKey || user.whatsappAccessToken;
      const phoneNumberId = config.phoneNumberId || user.whatsappPhoneNumberId;

      if (!accessToken) {
        throw new Error('WhatsApp access token is missing. Please configure it in Settings.');
      }

      if (!phoneNumberId) {
        throw new Error('WhatsApp phone number ID is missing. Please configure it in Settings.');
      }

      // Check if WhatsApp is active (only fail if explicitly disabled)
      const isActive = config.isActive !== false; // Default to true if not set or undefined
      
      // Only throw error if explicitly disabled (isActive === false)
    //   if (config.isActive === false) {
    //     throw new Error('WhatsApp integration is disabled. Please enable it in Settings.');
    //   }

      return {
        accessToken,
        phoneNumberId,
        businessPhone: config.phoneNumber,
        webhookUrl: config.webhookUrl || user.whatsappWebhookUrl,
        verifyToken: config.verifyToken,
        isActive
      };
    } catch (error) {
      console.error('Error getting user WhatsApp config:', error);
      throw error;
    }
  }

  /**
   * Send a text message via WhatsApp Business API
   */
  async sendTextMessage(userId, to, message, options = {}) {
    try {
      const config = await this.getUserConfig(userId);
      
      // Format phone number (remove + and ensure it's clean)
      const cleanPhoneNumber = to.replace(/\D/g, '');
      
      const messageData = {
        messaging_product: 'whatsapp',
        to: cleanPhoneNumber,
        type: 'text',
        text: {
          body: message
        }
      };

      // Add preview URL option if specified
      if (options.previewUrl !== undefined) {
        messageData.text.preview_url = options.previewUrl;
      }

      const response = await axios.post(
        `${this.baseURL}/${config.phoneNumberId}/messages`,
        messageData,
        {
          headers: {
            'Authorization': `Bearer ${config.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('WhatsApp message sent successfully:', response.data);
      return {
        success: true,
        messageId: response.data.messages[0].id,
        whatsappId: response.data.messages[0].wamid,
        to: cleanPhoneNumber,
        businessPhone: config.businessPhone,
        status: 'sent'
      };

    } catch (error) {
      console.error('Error sending WhatsApp message:', error.response?.data || error.message);
      
      // Handle specific WhatsApp API errors
      const errorMessage = this.parseWhatsAppError(error);
      
      throw new Error(`Failed to send WhatsApp message: ${errorMessage}`);
    }
  }

  /**
   * Send a template message via WhatsApp Business API
   */
  async sendTemplateMessage(userId, to, templateName, templateLanguage = 'en', parameters = []) {
    try {
      const config = await this.getUserConfig(userId);
      const cleanPhoneNumber = to.replace(/\D/g, '');
      
      const messageData = {
        messaging_product: 'whatsapp',
        to: cleanPhoneNumber,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: templateLanguage
          }
        }
      };

      // Add parameters if provided
      if (parameters.length > 0) {
        messageData.template.components = [{
          type: 'body',
          parameters: parameters.map(param => ({
            type: 'text',
            text: param.toString()
          }))
        }];
      }

      const response = await axios.post(
        `${this.baseURL}/${config.phoneNumberId}/messages`,
        messageData,
        {
          headers: {
            'Authorization': `Bearer ${config.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('WhatsApp template message sent successfully:', response.data);
      return {
        success: true,
        messageId: response.data.messages[0].id,
        whatsappId: response.data.messages[0].wamid,
        to: cleanPhoneNumber,
        businessPhone: config.businessPhone,
        status: 'sent',
        templateName
      };

    } catch (error) {
      console.error('Error sending WhatsApp template message:', error.response?.data || error.message);
      const errorMessage = this.parseWhatsAppError(error);
      throw new Error(`Failed to send WhatsApp template message: ${errorMessage}`);
    }
  }

  /**
   * Send media message (image, document, etc.)
   */
  async sendMediaMessage(userId, to, mediaType, mediaUrl, caption = '', filename = '') {
    try {
      const config = await this.getUserConfig(userId);
      const cleanPhoneNumber = to.replace(/\D/g, '');
      
      const messageData = {
        messaging_product: 'whatsapp',
        to: cleanPhoneNumber,
        type: mediaType
      };

      // Configure based on media type
      switch (mediaType) {
        case 'image':
          messageData.image = {
            link: mediaUrl
          };
          if (caption) messageData.image.caption = caption;
          break;
          
        case 'document':
          messageData.document = {
            link: mediaUrl
          };
          if (caption) messageData.document.caption = caption;
          if (filename) messageData.document.filename = filename;
          break;
          
        case 'video':
          messageData.video = {
            link: mediaUrl
          };
          if (caption) messageData.video.caption = caption;
          break;
          
        case 'audio':
          messageData.audio = {
            link: mediaUrl
          };
          break;
          
        default:
          throw new Error(`Unsupported media type: ${mediaType}`);
      }

      const response = await axios.post(
        `${this.baseURL}/${config.phoneNumberId}/messages`,
        messageData,
        {
          headers: {
            'Authorization': `Bearer ${config.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('WhatsApp media message sent successfully:', response.data);
      return {
        success: true,
        messageId: response.data.messages[0].id,
        whatsappId: response.data.messages[0].wamid,
        to: cleanPhoneNumber,
        businessPhone: config.businessPhone,
        status: 'sent',
        mediaType,
        mediaUrl
      };

    } catch (error) {
      console.error('Error sending WhatsApp media message:', error.response?.data || error.message);
      const errorMessage = this.parseWhatsAppError(error);
      throw new Error(`Failed to send WhatsApp media message: ${errorMessage}`);
    }
  }

  /**
   * Test WhatsApp connection
   */
  async testConnection(userId) {
    try {
      const config = await this.getUserConfig(userId);
      
      // Make a simple API call to verify the connection
      const response = await axios.get(
        `${this.baseURL}/${config.phoneNumberId}`,
        {
          headers: {
            'Authorization': `Bearer ${config.accessToken}`
          }
        }
      );

      console.log('WhatsApp connection test successful:', response.data);
      
      // Update user's connection status
      await User.findByIdAndUpdate(userId, {
        'whatsappConfig.isConnected': true,
        'whatsappConfig.lastConnectionTest': new Date()
      });

      return {
        success: true,
        phoneNumber: response.data.display_phone_number,
        verifiedName: response.data.verified_name,
        status: 'Connected to WhatsApp Business API',
        timestamp: new Date()
      };

    } catch (error) {
      console.error('WhatsApp connection test failed:', error.response?.data || error.message);
      
      // Update user's connection status
      await User.findByIdAndUpdate(userId, {
        'whatsappConfig.isConnected': false,
        'whatsappConfig.lastConnectionTest': new Date()
      });

      const errorMessage = this.parseWhatsAppError(error);
      throw new Error(`WhatsApp connection test failed: ${errorMessage}`);
    }
  }

  /**
   * Get message templates
   */
  async getMessageTemplates(userId) {
    try {
      const config = await this.getUserConfig(userId);
      
      const response = await axios.get(
        `${this.baseURL}/${config.phoneNumberId}/message_templates`,
        {
          headers: {
            'Authorization': `Bearer ${config.accessToken}`
          }
        }
      );

      const templates = response.data.data.map(template => ({
        id: template.id,
        name: template.name,
        status: template.status,
        language: template.language,
        category: template.category,
        components: template.components
      }));

      return {
        success: true,
        templates
      };

    } catch (error) {
      console.error('Error fetching WhatsApp templates:', error.response?.data || error.message);
      const errorMessage = this.parseWhatsAppError(error);
      throw new Error(`Failed to fetch WhatsApp templates: ${errorMessage}`);
    }
  }

  /**
   * Mark message as read
   */
  async markMessageAsRead(userId, messageId) {
    try {
      const config = await this.getUserConfig(userId);
      
      const response = await axios.post(
        `${this.baseURL}/${config.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          status: 'read',
          message_id: messageId
        },
        {
          headers: {
            'Authorization': `Bearer ${config.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('Message marked as read:', response.data);
      return { success: true };

    } catch (error) {
      console.error('Error marking message as read:', error.response?.data || error.message);
      throw new Error('Failed to mark message as read');
    }
  }

  /**
   * Parse WhatsApp API errors for better user feedback
   */
  parseWhatsAppError(error) {
    if (error.response?.data?.error) {
      const whatsappError = error.response.data.error;
      
      switch (whatsappError.code) {
        case 100:
          return 'Invalid parameter provided';
        case 190:
          return 'Invalid access token';
        case 131056:
          return 'Message failed to send - recipient may have blocked business account';
        case 131051:
          return 'User phone number not found on WhatsApp';
        case 131052:
          return 'Message template does not exist';
        case 131053:
          return 'Message template is not approved';
        case 80007:
          return 'Rate limit exceeded - too many messages sent';
        case 131031:
          return 'Message could not be delivered - user may be offline';
        default:
          return whatsappError.message || 'Unknown WhatsApp API error';
      }
    }
    
    return error.message || 'Network error occurred';
  }

  /**
   * Save message to database
   */
  async saveMessage(userId, messageData) {
    try {
      const conversationId = `${userId}_${messageData.to}`;
      
      // Prepare whatsappData object according to the Message schema
      let whatsappData = undefined;
      if (messageData.messageId || messageData.whatsappId || messageData.profile_name || messageData.wa_id) {
        whatsappData = {
          wa_id: messageData.wa_id || undefined,
          profile_name: messageData.profile_name || undefined,
          timestamp: messageData.timestamp || undefined,
          type: messageData.type || 'text',
          wamid: messageData.whatsappId || messageData.messageId || undefined,
          context: messageData.context || undefined
        };
        
        // Remove undefined values to avoid schema issues
        Object.keys(whatsappData).forEach(key => {
          if (whatsappData[key] === undefined) {
            delete whatsappData[key];
          }
        });
        
        // Only include whatsappData if it has actual content
        if (Object.keys(whatsappData).length === 0) {
          whatsappData = undefined;
        }
      }
      
      const message = new Message({
        conversationId,
        from: messageData.from || 'system',
        to: messageData.to,
        content: messageData.content,
        type: messageData.type || 'text',
        direction: messageData.direction || 'outbound',
        status: messageData.status || 'sent',
        messageId: messageData.whatsappId || messageData.messageId || undefined, // Use undefined instead of null to avoid duplicate key issues
        assignedTo: userId,
        leadId: messageData.leadId || null,
        timestamp: new Date(),
        whatsappData: whatsappData,
        error: messageData.error || null,
        templateData: messageData.templateData || undefined,
        media: messageData.media || undefined
      });

      await message.save();
      return message;
      
    } catch (error) {
      console.error('Error saving message to database:', error);
      throw error;
    }
  }
}

export default new WhatsAppService();
