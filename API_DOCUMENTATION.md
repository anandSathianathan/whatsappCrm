# WhatsApp CRM API Documentation

## 🚀 Base URL
```
Development: http://localhost:5000/api
Production: https://your-domain.com/api
```

## 🔑 Authentication

Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## 📋 Response Format

### Success Response
```json
{
  "message": "Success message",
  "data": { ... }
}
```

### Error Response
```json
{
  "message": "Error message",
  "error": "Detailed error info"
}
```

---

## 🔐 Authentication Endpoints

### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "businessName": "ABC Clinic",
  "businessType": "clinic",
  "phone": "+919876543210"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "businessName": "ABC Clinic",
    "businessType": "clinic",
    "role": "admin"
  }
}
```

### Login
```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "jwt_token_here",
  "user": { ... },
  "subscription": {
    "planType": "trial",
    "status": "active",
    "endDate": "2024-01-15T00:00:00.000Z",
    "daysRemaining": 5,
    "isActive": true
  }
}
```

### Get Profile
```http
GET /auth/profile
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "businessName": "ABC Clinic",
    "whatsappConnected": false
  },
  "subscription": { ... }
}
```

### Update Profile
```http
PUT /auth/profile
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "John Smith",
  "businessName": "XYZ Clinic",
  "phone": "+919876543210"
}
```

### Change Password
```http
PUT /auth/change-password
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

---

## 💳 Subscription Endpoints

### Get Subscription Status
```http
GET /subscriptions/status
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "hasSubscription": true,
  "subscription": {
    "id": "subscription_id",
    "planType": "monthly",
    "status": "active",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-02-01T00:00:00.000Z",
    "daysRemaining": 15,
    "isActive": true,
    "features": {
      "maxAutoReplies": 20,
      "maxLeads": 500,
      "maxAgents": 3,
      "analytics": true,
      "bulkMessaging": true
    }
  }
}
```

### Start Free Trial
```http
POST /subscriptions/trial
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "message": "Free trial started successfully",
  "subscription": {
    "id": "subscription_id",
    "planType": "trial",
    "endDate": "2024-01-15T00:00:00.000Z",
    "daysRemaining": 7,
    "features": { ... }
  }
}
```

### Get Available Plans
```http
GET /subscriptions/plans
```

**Response:**
```json
{
  "plans": {
    "trial": {
      "name": "Free Trial",
      "price": 0,
      "duration": "7 days",
      "features": {
        "maxAutoReplies": 5,
        "maxLeads": 50,
        "maxAgents": 1,
        "analytics": false,
        "bulkMessaging": false
      }
    },
    "monthly": {
      "name": "Monthly Plan",
      "price": 499,
      "duration": "1 month",
      "features": { ... }
    },
    "yearly": {
      "name": "Yearly Plan",
      "price": 4999,
      "duration": "12 months",
      "savings": "₹999 (2 months free)",
      "features": { ... }
    }
  }
}
```

### Create Payment Order
```http
POST /subscriptions/create-order
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "planType": "monthly"
}
```

**Response:**
```json
{
  "orderId": "order_razorpay_id",
  "amount": 49900,
  "currency": "INR",
  "planType": "monthly",
  "key": "rzp_test_xxxxxxxxxx"
}
```

### Verify Payment
```http
POST /subscriptions/verify-payment
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "razorpay_order_id": "order_id",
  "razorpay_payment_id": "payment_id",
  "razorpay_signature": "signature",
  "planType": "monthly"
}
```

**Response:**
```json
{
  "message": "Payment verified and subscription activated successfully",
  "subscription": { ... }
}
```

### Cancel Subscription
```http
POST /subscriptions/cancel
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "message": "Subscription cancelled successfully",
  "subscription": {
    "id": "subscription_id",
    "status": "cancelled",
    "endDate": "2024-02-01T00:00:00.000Z"
  }
}
```

---

## 👥 User Management Endpoints

### Get User's Agents
```http
GET /users/my/agents
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "agents": [
    {
      "id": "agent_id",
      "name": "Agent Name",
      "email": "agent@example.com",
      "phone": "+919876543210",
      "role": "agent",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Create Agent
```http
POST /users/agents
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Agent Name",
  "email": "agent@example.com",
  "password": "password123",
  "phone": "+919876543210"
}
```

### Update Agent
```http
PUT /users/agents/:id
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Updated Name",
  "email": "newemail@example.com",
  "isActive": true
}
```

### Update WhatsApp Config
```http
PUT /users/whatsapp-config
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "whatsappNumber": "+919876543210",
  "whatsappBusinessId": "business_id",
  "whatsappPhoneNumberId": "phone_number_id",
  "whatsappAccessToken": "access_token"
}
```

---

## 🤖 Auto-Reply Endpoints

### Get Auto-Replies
```http
GET /auto-replies
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "autoReplies": [
    {
      "id": "auto_reply_id",
      "name": "Welcome Message",
      "triggerType": "first-message",
      "response": "Welcome! How can we help?",
      "isActive": true,
      "priority": 1,
      "usageCount": 25,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Create Auto-Reply
```http
POST /auto-replies
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Location Info",
  "triggerType": "keyword",
  "triggerCondition": {
    "keywords": ["location", "address", "where"]
  },
  "response": "We are located at MG Road, Kochi. Near Metro Station.",
  "priority": 2
}
```

**Trigger Types:**
- `first-message`: For new contacts
- `keyword`: Based on message keywords
- `off_hours`: Outside business hours
- `fallback`: Default response

**Example Off-Hours Trigger:**
```json
{
  "name": "Off Hours Reply",
  "triggerType": "off_hours",
  "triggerCondition": {
    "offHoursStart": "18:00",
    "offHoursEnd": "09:00",
    "timezone": "Asia/Kolkata"
  },
  "response": "We are currently offline. We'll respond by 9 AM tomorrow."
}
```

### Update Auto-Reply
```http
PUT /auto-replies/:id
```

### Delete Auto-Reply
```http
DELETE /auto-replies/:id
```

### Toggle Auto-Reply Status
```http
PATCH /auto-replies/:id/toggle
```

---

## 👤 Lead Management Endpoints

### Get Leads
```http
GET /leads?page=1&limit=20&status=new&priority=high&search=john
```

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `status`: Filter by status (new, contacted, qualified, etc.)
- `priority`: Filter by priority (low, medium, high)
- `search`: Search in name, phone, email, notes
- `sortBy`: Sort field (default: lastMessageAt)
- `sortOrder`: asc or desc (default: desc)

**Response:**
```json
{
  "leads": [
    {
      "id": "lead_id",
      "whatsappNumber": "+919876543210",
      "name": "John Doe",
      "email": "john@example.com",
      "status": "new",
      "priority": "high",
      "tags": ["interested", "real-estate"],
      "notes": "Looking for 2BHK apartment",
      "assignedTo": {
        "id": "agent_id",
        "name": "Agent Name"
      },
      "messageCount": 5,
      "lastMessage": {
        "content": "When can we schedule a visit?",
        "direction": "inbound",
        "timestamp": "2024-01-01T10:30:00.000Z"
      },
      "lastMessageAt": "2024-01-01T10:30:00.000Z",
      "createdAt": "2024-01-01T09:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalLeads": 89,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### Get Lead by ID
```http
GET /leads/:id
```

### Create Lead
```http
POST /leads
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "whatsappNumber": "+919876543210",
  "name": "Jane Smith",
  "email": "jane@example.com",
  "status": "new",
  "priority": "medium",
  "tags": ["website", "inquiry"],
  "notes": "Interested in our services",
  "customFields": {
    "source": "website",
    "budget": "50000"
  }
}
```

### Update Lead
```http
PUT /leads/:id
```

### Delete Lead
```http
DELETE /leads/:id
```

### Get Lead Statistics
```http
GET /leads/stats/overview
```

**Response:**
```json
{
  "totalLeads": 150,
  "newLeadsToday": 5,
  "statusBreakdown": {
    "new": 45,
    "contacted": 30,
    "qualified": 25,
    "proposal": 15,
    "closed_won": 20,
    "closed_lost": 15
  }
}
```

---

## 💬 Message Endpoints

### Get Inbox (Latest Conversations)
```http
GET /messages/inbox?page=1&limit=20
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "messages": [
    {
      "id": "message_id",
      "leadId": {
        "id": "lead_id",
        "name": "John Doe",
        "whatsappNumber": "+919876543210",
        "status": "contacted"
      },
      "direction": "inbound",
      "content": {
        "text": "Hi, I'm interested in your services"
      },
      "status": "delivered",
      "isAutoReply": false,
      "timestamp": "2024-01-01T10:30:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

### Get Messages for a Lead
```http
GET /messages/lead/:leadId?page=1&limit=50
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "messages": [
    {
      "id": "message_id",
      "direction": "outbound",
      "content": {
        "text": "Thank you for your interest. How can we help?"
      },
      "status": "read",
      "sentBy": {
        "id": "user_id",
        "name": "Agent Name",
        "role": "agent"
      },
      "timestamp": "2024-01-01T10:35:00.000Z"
    }
  ],
  "lead": {
    "id": "lead_id",
    "name": "John Doe",
    "whatsappNumber": "+919876543210",
    "status": "contacted"
  },
  "pagination": { ... }
}
```

### Send Message
```http
POST /messages/send
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "leadId": "lead_id",
  "content": {
    "text": "Thank you for your inquiry. We'll get back to you soon."
  },
  "type": "text"
}
```

**For Media Messages:**
```json
{
  "leadId": "lead_id",
  "content": {
    "mediaUrl": "https://example.com/image.jpg",
    "mediaType": "image",
    "caption": "Our latest property photos"
  },
  "type": "media"
}
```

### Mark Messages as Read
```http
PATCH /messages/mark-read
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "messageIds": ["message_id_1", "message_id_2"]
}
```

### Search Messages
```http
GET /messages/search?query=appointment&leadId=lead_id&page=1
```

**Headers:** `Authorization: Bearer <token>`

### Get Message Statistics
```http
GET /messages/stats?startDate=2024-01-01&endDate=2024-01-31
```

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "totalMessages": 1250,
  "autoReplyCount": 300,
  "dailyStats": [
    {
      "_id": "2024-01-01",
      "inbound": 25,
      "outbound": 18
    }
  ]
}
```

---

## 📱 WhatsApp Endpoints

### Webhook Verification
```http
GET /whatsapp/webhook?hub.mode=subscribe&hub.verify_token=your_token&hub.challenge=challenge_code
```

### Webhook Handler (Internal)
```http
POST /whatsapp/webhook
```

### Send Message via WhatsApp
```http
POST /whatsapp/send-message
```

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "to": "+919876543210",
  "message": "Hello from WhatsApp CRM!",
  "type": "text"
}
```

---

## 📊 Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden (subscription/feature restrictions)
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

## 🚨 Error Codes

### Subscription Errors
```json
{
  "message": "No active subscription found",
  "subscriptionRequired": true
}
```

```json
{
  "message": "Your subscription has expired",
  "subscriptionExpired": true
}
```

### Feature Restriction Errors
```json
{
  "message": "This feature is not available in your current plan",
  "featureRestricted": true,
  "feature": "analytics"
}
```

### Usage Limit Errors
```json
{
  "message": "You have reached the limit for maxAutoReplies",
  "limitReached": true,
  "currentCount": 5,
  "limit": 5
}
```

---

## 📝 Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: Additional rate limiting on login/register
- **WhatsApp Webhook**: No rate limiting (internal use)

## 🔧 Testing

Use the included test script:
```bash
node test-api.js
```

Or test individual endpoints with curl:
```bash
# Health check
curl http://localhost:5000/health

# Get plans
curl http://localhost:5000/api/subscriptions/plans

# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123","businessName":"Test Business"}'
```
