# WhatsApp Business API Integration

This document outlines the complete WhatsApp messaging functionality implemented in the WhatsApp CRM system.

## Overview

The WhatsApp messaging system integrates with the official WhatsApp Business API to enable:
- Sending text messages
- Sending media messages (images, documents, videos, audio)
- Sending template messages
- Real-time message status tracking
- Connection testing and validation
- Webhook handling for incoming messages

## Setup Requirements

### 1. WhatsApp Business Account
- Verified WhatsApp Business Account
- Meta Business Manager access
- WhatsApp Business API access token
- Phone Number ID from WhatsApp Business

### 2. Configuration Fields

| Field | Purpose | Required |
|-------|---------|----------|
| Phone Number ID | WhatsApp Business Account identifier | Yes |
| Business Phone Number | Your actual business phone number | Yes |
| Access Token | WhatsApp Business API access token | Yes |
| Webhook URL | URL to receive WhatsApp webhooks | Yes |
| Verify Token | Token for webhook verification | Yes |
| Is Active | Enable/disable WhatsApp integration | Yes |

## API Endpoints

### 1. Send Text Message
```http
POST /api/whatsapp/send-message
```

**Request Body:**
```json
{
  "to": "+1234567890",
  "message": "Hello from WhatsApp CRM!",
  "type": "text",
  "leadId": "optional-lead-id"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message sent successfully via WhatsApp",
  "data": {
    "messageId": "database-message-id",
    "whatsappMessageId": "whatsapp-api-message-id",
    "whatsappId": "wamid.xxx",
    "to": "1234567890",
    "content": "Hello from WhatsApp CRM!",
    "type": "text",
    "status": "sent",
    "timestamp": "2025-08-05T..."
  }
}
```

### 2. Send Media Message
```http
POST /api/whatsapp/send-media
```

**Request Body:**
```json
{
  "to": "+1234567890",
  "mediaType": "image",
  "mediaUrl": "https://example.com/image.jpg",
  "caption": "Check out this image!",
  "filename": "image.jpg",
  "leadId": "optional-lead-id"
}
```

**Supported Media Types:**
- `image` - JPEG, PNG images
- `document` - PDF, DOC, DOCX, etc.
- `video` - MP4, AVI videos
- `audio` - MP3, WAV audio files

### 3. Send Template Message
```http
POST /api/whatsapp/send-template
```

**Request Body:**
```json
{
  "to": "+1234567890",
  "templateName": "hello_world",
  "templateLanguage": "en",
  "parameters": ["John", "Doe"],
  "leadId": "optional-lead-id"
}
```

### 4. Test Connection
```http
POST /api/whatsapp/test-connection
```

**Response:**
```json
{
  "success": true,
  "message": "WhatsApp connection test successful",
  "data": {
    "success": true,
    "phoneNumber": "+1234567890",
    "verifiedName": "Business Name",
    "status": "Connected to WhatsApp Business API",
    "timestamp": "2025-08-05T..."
  }
}
```

### 5. Get Templates
```http
GET /api/whatsapp/templates
```

**Response:**
```json
{
  "success": true,
  "message": "Templates retrieved successfully",
  "data": [
    {
      "id": "template-id",
      "name": "hello_world",
      "status": "APPROVED",
      "language": "en",
      "category": "UTILITY",
      "components": [...]
    }
  ]
}
```

### 6. Mark Message as Read
```http
POST /api/whatsapp/mark-read
```

**Request Body:**
```json
{
  "messageId": "whatsapp-message-id"
}
```

## Service Layer (`whatsappService.js`)

### Core Methods

#### `sendTextMessage(userId, to, message, options)`
Sends a text message via WhatsApp Business API.

**Parameters:**
- `userId` - User's database ID
- `to` - Recipient phone number
- `message` - Message content
- `options` - Additional options (preview_url, etc.)

#### `sendMediaMessage(userId, to, mediaType, mediaUrl, caption, filename)`
Sends media messages (image, document, video, audio).

#### `sendTemplateMessage(userId, to, templateName, templateLanguage, parameters)`
Sends pre-approved template messages with dynamic parameters.

#### `testConnection(userId)`
Tests the WhatsApp Business API connection and updates user's connection status.

#### `getMessageTemplates(userId)`
Retrieves all available message templates for the user's account.

#### `markMessageAsRead(userId, messageId)`
Marks a specific message as read in WhatsApp.

### Error Handling

The service includes comprehensive error handling for common WhatsApp API errors:

| Error Code | Description | User-Friendly Message |
|------------|-------------|----------------------|
| 100 | Invalid parameter | Invalid parameter provided |
| 190 | Invalid access token | Invalid access token |
| 131056 | Message failed | Recipient may have blocked business account |
| 131051 | User not found | User phone number not found on WhatsApp |
| 131052 | Template not found | Message template does not exist |
| 131053 | Template not approved | Message template is not approved |
| 80007 | Rate limit exceeded | Too many messages sent |
| 131031 | Message undeliverable | Message could not be delivered |

## Database Schema Updates

### Message Model Enhancements

```javascript
// New fields added to Message schema
{
  type: {
    enum: ['text', 'image', 'audio', 'video', 'document', 'location', 'contact', 'sticker', 'template']
  },
  status: {
    enum: ['sent', 'delivered', 'read', 'failed', 'pending']
  },
  whatsappData: {
    wa_id: String,
    profile_name: String,
    timestamp: String,
    type: String,
    wamid: String, // WhatsApp message ID
    context: {
      from: String,
      id: String
    }
  },
  error: String, // Store error message if failed
  templateData: {
    name: String,
    language: String,
    parameters: [String]
  },
  leadId: ObjectId // Reference to Lead
}
```

### User Model Enhancements

```javascript
// Enhanced whatsappConfig in User schema
{
  whatsappConfig: {
    apiKey: String,
    phoneNumber: String,
    phoneNumberId: String, // WhatsApp Business Account Phone Number ID
    webhookUrl: String,
    verifyToken: String,
    isActive: Boolean,
    isConnected: Boolean,
    lastConnectionCheck: Date,
    lastConnectionTest: Date
  }
}
```

## Frontend Integration

### WhatsApp Test Page (`/whatsapp-test`)

A comprehensive test interface that allows users to:
- Test WhatsApp API connection
- Send text messages
- Send media messages
- Send template messages
- Load and view available templates
- View detailed response data

### Settings Page Integration

Enhanced WhatsApp configuration section with:
- Phone Number ID input
- Business Phone Number input
- Access Token input (password field)
- Webhook URL input
- Verify Token input
- Active status toggle
- Test connection button

## Webhook Integration

### Incoming Message Processing

The system processes incoming WhatsApp webhooks to:
- Create message records in database
- Trigger auto-reply rules
- Update message statuses
- Handle media attachments
- Process message reactions and status updates

### Webhook Verification

Automatic webhook verification using the configured verify token ensures secure communication with WhatsApp servers.

## Security Features

1. **Token Validation** - All API requests require valid JWT authentication
2. **Webhook Verification** - Secure webhook validation using verify tokens
3. **Rate Limiting** - Built-in protection against API rate limits
4. **Error Sanitization** - User-friendly error messages without exposing sensitive data
5. **Phone Number Formatting** - Automatic phone number validation and formatting

## Usage Examples

### Basic Text Message
```javascript
const response = await api.post('/whatsapp/send-message', {
  to: '+1234567890',
  message: 'Hello! Thank you for your inquiry.',
  type: 'text'
});
```

### Media Message with Caption
```javascript
const response = await api.post('/whatsapp/send-media', {
  to: '+1234567890',
  mediaType: 'image',
  mediaUrl: 'https://example.com/brochure.jpg',
  caption: 'Here is our latest product brochure!'
});
```

### Template Message with Parameters
```javascript
const response = await api.post('/whatsapp/send-template', {
  to: '+1234567890',
  templateName: 'appointment_reminder',
  templateLanguage: 'en',
  parameters: ['John Doe', '2025-08-06', '10:00 AM']
});
```

## Monitoring and Analytics

The system tracks:
- Message delivery rates
- Response times
- Failed message attempts
- Connection status
- Template usage statistics
- User engagement metrics

## Best Practices

1. **Message Templates** - Use approved templates for promotional messages
2. **Rate Limiting** - Respect WhatsApp's rate limits (varies by tier)
3. **User Consent** - Ensure user opt-in before sending messages
4. **Content Quality** - Follow WhatsApp's content guidelines
5. **Error Handling** - Implement robust error handling and retry logic
6. **Testing** - Use the test interface to validate configurations

## Troubleshooting

### Common Issues

1. **Invalid Access Token**
   - Verify token is active in Meta Business Manager
   - Check token permissions and expiration

2. **Phone Number Not Found**
   - Ensure phone number is registered on WhatsApp
   - Verify international format (+country code)

3. **Template Not Approved**
   - Check template status in Meta Business Manager
   - Submit template for approval if needed

4. **Connection Test Fails**
   - Verify all configuration fields are correct
   - Check network connectivity
   - Validate webhook URL accessibility

### Debug Mode

Enable debug logging by setting environment variables:
```bash
DEBUG_WHATSAPP=true
NODE_ENV=development
```

This will provide detailed logs of API requests and responses for troubleshooting.

## Conclusion

This WhatsApp Business API integration provides a complete messaging solution with robust error handling, comprehensive features, and user-friendly interfaces. The system is designed to scale with your business needs while maintaining reliability and security.
