# WhatsApp CRM Backend

A comprehensive backend API for managing WhatsApp business communications with Razorpay payment integration.

## 🚀 Features

- **User Authentication & Management**
  - JWT-based authentication
  - User registration and login
  - Agent management system
  - Role-based access control

- **Subscription Management with Razorpay**
  - Free trial (7 days)
  - Monthly and yearly subscription plans
  - Automatic payment verification
  - Webhook handling for payment events
  - Feature-based access control

- **WhatsApp Integration**
  - WhatsApp Cloud API integration
  - Webhook for incoming messages
  - Message sending capabilities
  - Auto-reply system

- **Lead Management**
  - Contact/lead tracking
  - Status and priority management
  - Lead assignment to agents
  - Custom fields support

- **Auto-Reply System**
  - First-time message auto-replies
  - Keyword-based responses
  - Off-hours automatic responses
  - Configurable priority system

- **Message Management**
  - Inbox view with latest conversations
  - Message history per lead
  - Message search functionality
  - Read/unread status tracking

## 🛠️ Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: MongoDB + Mongoose
- **Authentication**: JWT
- **Payments**: Razorpay
- **Security**: Helmet, CORS, Rate Limiting

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- Razorpay account
- WhatsApp Business API access

## ⚙️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd whatsapp-crm-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Copy `.env.example` to `.env` and configure:
   ```bash
   cp .env .env.local
   ```

4. **Configure Environment Variables**
   ```env
   # Database
   MONGODB_URI=mongodb://localhost:27017/whatsapp-crm
   
   # JWT
   JWT_SECRET=your_super_secret_jwt_key
   
   # Razorpay
   RAZORPAY_KEY_ID=your_razorpay_key_id
   RAZORPAY_KEY_SECRET=your_razorpay_key_secret
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   
   # WhatsApp
   WHATSAPP_API_TOKEN=your_whatsapp_api_token
   WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_webhook_verify_token
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
   
   # App Settings
   PORT=5000
   FRONTEND_URL=http://localhost:3000
   TRIAL_DAYS=7
   MONTHLY_PLAN_AMOUNT=49900
   YEARLY_PLAN_AMOUNT=499900
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Subscriptions (Razorpay)
- `GET /api/subscriptions/status` - Get subscription status
- `POST /api/subscriptions/trial` - Start free trial
- `GET /api/subscriptions/plans` - Get available plans
- `POST /api/subscriptions/create-order` - Create payment order
- `POST /api/subscriptions/verify-payment` - Verify payment
- `POST /api/subscriptions/cancel` - Cancel subscription
- `POST /api/subscriptions/webhook` - Razorpay webhook

### Users & Agents
- `GET /api/users/my/agents` - Get user's agents
- `POST /api/users/agents` - Create new agent
- `PUT /api/users/agents/:id` - Update agent
- `DELETE /api/users/agents/:id` - Deactivate agent

### WhatsApp
- `GET /api/whatsapp/webhook` - Webhook verification
- `POST /api/whatsapp/webhook` - Handle incoming messages
- `POST /api/whatsapp/send-message` - Send message

### Auto-Replies
- `GET /api/auto-replies` - Get auto-replies
- `POST /api/auto-replies` - Create auto-reply
- `PUT /api/auto-replies/:id` - Update auto-reply
- `DELETE /api/auto-replies/:id` - Delete auto-reply
- `PATCH /api/auto-replies/:id/toggle` - Toggle active status

### Leads
- `GET /api/leads` - Get leads (with filters)
- `POST /api/leads` - Create new lead
- `GET /api/leads/:id` - Get lead by ID
- `PUT /api/leads/:id` - Update lead
- `DELETE /api/leads/:id` - Deactivate lead
- `GET /api/leads/stats/overview` - Get lead statistics

### Messages
- `GET /api/messages/inbox` - Get inbox (latest conversations)
- `GET /api/messages/lead/:leadId` - Get messages for lead
- `POST /api/messages/send` - Send message to lead
- `PATCH /api/messages/mark-read` - Mark messages as read
- `GET /api/messages/search` - Search messages
- `GET /api/messages/stats` - Get message statistics

## 💳 Razorpay Integration

### Payment Plans
- **Free Trial**: 7 days, ₹0
- **Monthly Plan**: ₹499/month
- **Yearly Plan**: ₹4,999/year (2 months free)

### Features by Plan
| Feature | Trial | Monthly | Yearly |
|---------|-------|---------|--------|
| Auto-Replies | 5 | 20 | 50 |
| Leads | 50 | 500 | 2000 |
| Agents | 1 | 3 | 10 |
| Analytics | ❌ | ✅ | ✅ |
| Bulk Messaging | ❌ | ✅ | ✅ |

### Payment Flow
1. User selects a plan
2. Frontend calls `/api/subscriptions/create-order`
3. Razorpay order is created
4. User completes payment on frontend
5. Frontend calls `/api/subscriptions/verify-payment`
6. Payment is verified and subscription activated
7. User gains access to paid features

## 🔒 Security Features

- JWT token authentication
- Password hashing with bcrypt
- Rate limiting (100 requests per 15 minutes)
- CORS protection
- Helmet for security headers
- Input validation and sanitization

## 📊 Subscription Middleware

The API includes middleware to check:
- **Authentication**: Valid JWT token
- **Subscription Status**: Active subscription required
- **Feature Access**: Plan-specific feature restrictions
- **Usage Limits**: Prevent exceeding plan limits

## 🔄 Auto-Reply System

### Trigger Types
1. **First Message**: Welcome new contacts
2. **Keyword**: Respond to specific words/phrases
3. **Off-Hours**: Handle queries outside business hours
4. **Fallback**: Default response when no other rules match

### Example Auto-Reply Configuration
```json
{
  "name": "Welcome Message",
  "triggerType": "first-message",
  "response": "Welcome to ABC Clinic! We'll get back to you shortly.",
  "isActive": true,
  "priority": 1
}
```

## 🚀 Deployment

### Environment Setup
1. Set `NODE_ENV=production`
2. Use MongoDB Atlas for database
3. Configure Razorpay production keys
4. Set up SSL certificates
5. Configure domain for webhooks

### Recommended Platforms
- **Backend**: Railway, Render, or Heroku
- **Database**: MongoDB Atlas
- **Domain**: Configure for webhook URLs

## 📝 License

MIT License

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For support, please contact [your-email@domain.com] or create an issue in the repository.
