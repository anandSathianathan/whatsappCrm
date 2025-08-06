# WhatsApp CRM - Complete Setup Guide

A comprehensive WhatsApp Customer Relationship Management system with auto-reply functionality, lead management, and Razorpay payment integration.

## 🚀 Features

### Backend Features
- **User Authentication**: JWT-based secure authentication
- **Subscription Management**: Razorpay integration for payments
- **WhatsApp Integration**: Send/receive messages via WhatsApp Cloud API
- **Auto-Reply System**: Intelligent automated responses with multiple trigger types
- **Lead Management**: Complete lead lifecycle management
- **Message History**: Store and track all conversations
- **Webhook Support**: Real-time message processing
- **Rate Limiting**: API protection with rate limiting
- **Security**: Helmet.js for security headers

### Frontend Features
- **React Dashboard**: Modern, responsive React application
- **Authentication Pages**: Login/Register with protected routes
- **Dashboard**: Overview with statistics and charts
- **Lead Management**: Create, edit, and manage leads
- **Message Interface**: WhatsApp-like chat interface
- **Auto-Reply Management**: Configure and manage automated responses
- **Settings**: User profile and WhatsApp configuration
- **Subscription**: Razorpay payment integration
- **Tailwind CSS**: Beautiful, responsive design

### Auto-Reply System
- **First Message**: Welcome new contacts
- **Keyword-Based**: Respond to specific keywords
- **Off-Hours**: Handle messages outside business hours
- **Fallback**: Default responses for unmatched messages
- **Priority System**: Control reply order and conditions
- **Usage Analytics**: Track auto-reply performance

## 📦 Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- Razorpay account for payments
- WhatsApp Business API access

### Backend Setup

1. **Clone and Install Dependencies**
   ```bash
   cd whatsappCrm
   npm install
   ```

2. **Environment Configuration**
   Create a `.env` file with the following variables:
   ```env
   # Environment
   NODE_ENV=development
   PORT=5000

   # MongoDB
   MONGODB_URI=mongodb://localhost:27017/whatsapp-crm

   # JWT Secret
   JWT_SECRET=your_super_secret_jwt_key_here

   # WhatsApp Cloud API
   WHATSAPP_API_TOKEN=your_whatsapp_api_token
   WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_webhook_verify_token
   WHATSAPP_WEBHOOK_SECRET=your_webhook_secret
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id

   # Razorpay
   RAZORPAY_KEY_ID=your_razorpay_key_id
   RAZORPAY_KEY_SECRET=your_razorpay_key_secret
   RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret

   # Frontend URL
   FRONTEND_URL=http://localhost:3000

   # Trial Settings
   TRIAL_DAYS=7
   MONTHLY_PLAN_AMOUNT=49900
   YEARLY_PLAN_AMOUNT=499900
   ```

3. **Start Backend Server**
   ```bash
   npm start
   ```
   Server will run on http://localhost:5000

### Frontend Setup

1. **Navigate to Frontend Directory**
   ```bash
   cd frontend
   npm install
   ```

2. **Start Frontend Development Server**
   ```bash
   npm start
   ```
   Frontend will run on http://localhost:3000

## 🔧 Configuration

### WhatsApp Cloud API Setup

1. **Create Facebook Developer Account**
   - Go to https://developers.facebook.com/
   - Create a new app and select "Business" type

2. **WhatsApp Business API**
   - Add WhatsApp product to your app
   - Get Phone Number ID and Access Token
   - Configure webhook URL: `https://yourdomain.com/webhook/whatsapp`

3. **Webhook Configuration**
   - Verify Token: Set in environment variable
   - Subscribe to messages and message_status events

### Razorpay Setup

1. **Create Razorpay Account**
   - Sign up at https://razorpay.com/
   - Get API Key ID and Secret from dashboard

2. **Webhook Configuration**
   - Set webhook URL: `https://yourdomain.com/api/subscriptions/webhook`
   - Enable payment and subscription events

## 🏗️ Project Structure

```
whatsappCrm/
├── server.js                 # Main server file
├── models/                   # Database models
│   ├── User.js
│   ├── Lead.js
│   ├── Message.js
│   ├── AutoReply.js
│   └── Subscription.js
├── routes/                   # API routes
│   ├── auth.js
│   ├── users.js
│   ├── leads.js
│   ├── messages.js
│   ├── autoReplies.js
│   ├── subscriptions.js
│   ├── whatsapp.js
│   └── webhook.js
├── middleware/               # Custom middleware
│   └── auth.js
├── services/                 # Business logic
│   ├── razorpayService.js
│   └── autoReplyService.js
├── utils/                    # Utility functions
│   └── validators.js
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   └── utils/
│   └── public/
└── docs/                     # Documentation
```

## 🎯 Usage

### Getting Started

1. **Registration**
   - Visit http://localhost:3000
   - Create new account
   - Automatic 7-day trial activation

2. **WhatsApp Configuration**
   - Go to Settings → WhatsApp tab
   - Enter Phone Number ID and Access Token
   - Test connection

3. **Auto-Reply Setup**
   - Navigate to Auto-Replies page
   - Create your first auto-reply
   - Configure trigger conditions

4. **Lead Management**
   - Add leads manually or receive via WhatsApp
   - Manage lead status and priority
   - Track conversation history

### Auto-Reply Types

#### 1. First Message Auto-Reply
- Triggers when someone messages for the first time
- Perfect for welcome messages
- Example: "Hi! Thanks for contacting us. How can we help you today?"

#### 2. Keyword-Based Auto-Reply
- Responds to specific keywords or phrases
- Case-insensitive matching
- Example: "pricing" → "Our pricing starts from ₹499/month..."

#### 3. Off-Hours Auto-Reply
- Automatic responses outside business hours
- Configurable time ranges
- Example: "We're currently closed. We'll respond during business hours."

#### 4. Fallback Auto-Reply
- Default response when no other auto-reply matches
- Lowest priority
- Example: "Thanks for your message. Our team will respond shortly."

### Lead Management Workflow

1. **Lead Creation**
   - Automatic: When someone sends first WhatsApp message
   - Manual: Add leads through the interface
   - Import: Bulk lead import (future feature)

2. **Lead Statuses**
   - **New**: Recently created leads
   - **Contacted**: Initial contact made
   - **Qualified**: Potential customers
   - **Converted**: Successful sales
   - **Lost**: Unsuccessful leads

3. **Lead Priorities**
   - **Low**: Standard follow-up
   - **Medium**: Regular priority
   - **High**: Important prospects
   - **Urgent**: Immediate attention required

### Message Management

1. **Conversation View**
   - WhatsApp-like interface
   - Real-time message status
   - Auto-reply indicators
   - Message search and filtering

2. **Sending Messages**
   - Manual message sending
   - Rich text support
   - Delivery status tracking
   - Auto-reply integration

## 🔒 Security Features

- JWT token authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Webhook signature verification
- CORS protection
- Helmet.js security headers
- Input validation and sanitization

## 📊 Analytics & Reporting

- Lead conversion tracking
- Auto-reply performance metrics
- Message volume statistics
- Subscription usage analytics
- Daily/weekly/monthly reports

## 🚢 Deployment

### Production Deployment

1. **Environment Setup**
   - Set NODE_ENV=production
   - Use production MongoDB URI
   - Configure production domain URLs

2. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   ```

3. **Deploy Options**
   - **Heroku**: Easy deployment with Git
   - **DigitalOcean**: Droplets with PM2
   - **AWS**: EC2 instances with Load Balancer
   - **Vercel**: Frontend deployment

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/whatsapp-crm
JWT_SECRET=your_production_jwt_secret
WHATSAPP_API_TOKEN=your_production_whatsapp_token
RAZORPAY_KEY_ID=your_production_razorpay_key
FRONTEND_URL=https://yourdomain.com
```

## 🛠️ Development

### Running Tests
```bash
# Backend tests
npm test

# Frontend tests
cd frontend
npm test
```

### Development Commands
```bash
# Backend development with nodemon
npm run dev

# Frontend development
cd frontend
npm start

# Build for production
cd frontend
npm run build
```

## 📋 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh tokens

### Lead Management
- `GET /api/leads` - List leads
- `POST /api/leads` - Create lead
- `GET /api/leads/:id` - Get lead details
- `PATCH /api/leads/:id` - Update lead
- `DELETE /api/leads/:id` - Delete lead

### Message Management
- `GET /api/messages` - List messages
- `POST /api/messages` - Send message
- `GET /api/messages/lead/:leadId` - Get lead messages

### Auto-Reply Management
- `GET /api/auto-replies` - List auto-replies
- `POST /api/auto-replies` - Create auto-reply
- `PATCH /api/auto-replies/:id` - Update auto-reply
- `DELETE /api/auto-replies/:id` - Delete auto-reply

### WhatsApp Integration
- `POST /api/whatsapp/send-message` - Send WhatsApp message
- `POST /api/whatsapp/test-connection` - Test WhatsApp connection
- `POST /webhook/whatsapp` - WhatsApp webhook endpoint

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support, email support@yourcompany.com or join our Slack channel.

## 🔗 Links

- [WhatsApp Cloud API Documentation](https://developers.facebook.com/docs/whatsapp/cloud-api/)
- [Razorpay Documentation](https://razorpay.com/docs/)
- [React Documentation](https://reactjs.org/docs/)
- [Express.js Documentation](https://expressjs.com/)
- [MongoDB Documentation](https://docs.mongodb.com/)

---

Made with ❤️ for better customer relationship management.
