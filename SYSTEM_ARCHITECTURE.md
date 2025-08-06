# WhatsApp CRM System Architecture

## 🏗️ System Overview Diagram

```mermaid
graph TB
    %% User Layer
    User1[👤 User/Admin]
    User2[👤 Agent]
    Customer[📱 WhatsApp Customer]
    
    %% Frontend Layer
    subgraph "Frontend Layer (React.js)"
        WebApp[🌐 Web Application]
        Dashboard[📊 Dashboard]
        LeadsPage[👥 Leads Management]
        MessagesPage[💬 Messages]
        SettingsPage[⚙️ Settings]
        PaymentPage[💳 Payment Gateway]
    end
    
    %% API Gateway
    subgraph "Backend Layer (Node.js + Express)"
        API[🔌 REST API Gateway]
        Auth[🔐 Authentication Service]
        LeadService[👥 Lead Management Service]
        MessageService[💬 Message Service]
        PaymentService[💰 Payment Service]
        WebhookService[🔗 Webhook Handler]
        NotificationService[🔔 Notification Service]
    end
    
    %% Database Layer
    subgraph "Database Layer"
        MongoDB[(🗄️ MongoDB)]
        UserCollection[Users Collection]
        LeadCollection[Leads Collection]
        MessageCollection[Messages Collection]
        SubscriptionCollection[Subscriptions Collection]
        AutoReplyCollection[Auto-Replies Collection]
    end
    
    %% External Services
    subgraph "External Services"
        WhatsAppAPI[📱 WhatsApp Business API]
        RazorpayAPI[💳 Razorpay Payment Gateway]
        EmailService[📧 Email Service]
        SMSService[📨 SMS Service]
    end
    
    %% File Storage
    subgraph "Storage"
        FileStorage[📁 File Storage]
        MediaFiles[🖼️ Media Files]
        BackupStorage[💾 Backup Storage]
    end
    
    %% Connections
    User1 --> WebApp
    User2 --> WebApp
    Customer --> WhatsAppAPI
    
    WebApp --> Dashboard
    WebApp --> LeadsPage
    WebApp --> MessagesPage
    WebApp --> SettingsPage
    WebApp --> PaymentPage
    
    WebApp --> API
    
    API --> Auth
    API --> LeadService
    API --> MessageService
    API --> PaymentService
    API --> WebhookService
    API --> NotificationService
    
    Auth --> MongoDB
    LeadService --> MongoDB
    MessageService --> MongoDB
    PaymentService --> MongoDB
    WebhookService --> MongoDB
    NotificationService --> MongoDB
    
    MongoDB --> UserCollection
    MongoDB --> LeadCollection
    MongoDB --> MessageCollection
    MongoDB --> SubscriptionCollection
    MongoDB --> AutoReplyCollection
    
    MessageService --> WhatsAppAPI
    PaymentService --> RazorpayAPI
    NotificationService --> EmailService
    NotificationService --> SMSService
    WebhookService --> RazorpayAPI
    
    MessageService --> FileStorage
    FileStorage --> MediaFiles
    MongoDB --> BackupStorage
    
    WhatsAppAPI -.-> WebhookService
    RazorpayAPI -.-> WebhookService
```

## 🔄 Data Flow Diagrams

### 1. User Registration & Subscription Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant D as Database
    participant R as Razorpay
    
    U->>F: Register Account
    F->>A: POST /auth/register
    A->>D: Create User Record
    A->>F: Return JWT Token
    F->>U: Registration Success
    
    U->>F: Start Trial
    F->>A: POST /subscriptions/trial
    A->>D: Update Subscription Status
    A->>F: Trial Activated
    
    U->>F: Choose Plan
    F->>A: POST /subscriptions/create-order
    A->>R: Create Payment Order
    R->>A: Return Order Details
    A->>F: Payment Order Created
    F->>U: Show Payment Gateway
    
    U->>R: Complete Payment
    R->>A: Webhook: Payment Success
    A->>D: Update Subscription
    A->>F: Subscription Activated
```

### 2. Lead Management Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant D as Database
    participant W as WhatsApp API
    
    U->>F: Add New Lead
    F->>A: POST /leads
    A->>D: Create Lead Record
    A->>F: Lead Created
    
    U->>F: Update Lead Status
    F->>A: PATCH /leads/:id
    A->>D: Update Lead
    A->>F: Status Updated
    
    U->>F: Send WhatsApp Message
    F->>A: POST /messages/send
    A->>W: Send Message
    W->>A: Message Status
    A->>D: Log Message
    A->>F: Message Sent
```

### 3. WhatsApp Message Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant W as WhatsApp API
    participant WH as Webhook Handler
    participant A as API
    participant D as Database
    participant AR as Auto-Reply Service
    participant U as User Dashboard
    
    C->>W: Send Message
    W->>WH: Webhook: Incoming Message
    WH->>A: Process Message
    A->>D: Store Message
    A->>AR: Check Auto-Reply Rules
    AR->>D: Get Auto-Reply Template
    AR->>W: Send Auto-Reply
    W->>C: Auto-Reply Message
    A->>U: Real-time Notification
```

## 🛠️ Technology Stack

### Frontend Technologies
```
📱 Frontend Stack:
├── React.js 18.x          (UI Framework)
├── Tailwind CSS           (Styling)
├── Lucide React           (Icons)
├── React Router DOM       (Routing)
├── Axios                  (HTTP Client)
├── React Hot Toast        (Notifications)
├── Chart.js               (Analytics)
└── React Hooks            (State Management)
```

### Backend Technologies
```
🔧 Backend Stack:
├── Node.js 18.x           (Runtime)
├── Express.js             (Web Framework)
├── MongoDB                (Database)
├── Mongoose               (ODM)
├── JWT                    (Authentication)
├── Bcrypt                 (Password Hashing)
├── Multer                 (File Upload)
├── Cors                   (Cross-Origin)
├── Helmet                 (Security)
└── Rate Limiting          (API Protection)
```

### External Integrations
```
🌐 External Services:
├── WhatsApp Business API  (Messaging)
├── Razorpay              (Payments)
├── NodeMailer            (Email)
├── Twilio                (SMS)
├── Cloudinary            (Media Storage)
└── JWT.io                (Token Validation)
```

## 📊 Database Schema

### User Collection
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hashed),
  businessName: String,
  role: Enum ['admin', 'agent'],
  subscription: {
    plan: Enum ['trial', 'monthly', 'yearly'],
    status: Enum ['active', 'expired', 'cancelled'],
    startDate: Date,
    endDate: Date,
    features: {
      maxLeads: Number,
      maxAgents: Number,
      maxAutoReplies: Number
    }
  },
  whatsappConfig: {
    phoneNumber: String,
    accessToken: String,
    webhookVerifyToken: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Lead Collection
```javascript
{
  _id: ObjectId,
  name: String,
  whatsappNumber: String,
  email: String,
  company: String,
  position: String,
  status: Enum ['new', 'contacted', 'qualified', 'converted', 'lost'],
  priority: Enum ['low', 'medium', 'high', 'urgent'],
  source: String,
  value: Number,
  currency: String,
  tags: [String],
  notes: String,
  customFields: Map,
  assignedTo: ObjectId (User),
  nextFollowUp: Date,
  lastContact: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Message Collection  
```javascript
{
  _id: ObjectId,
  leadId: ObjectId,
  userId: ObjectId,
  type: Enum ['text', 'image', 'document', 'audio'],
  content: String,
  mediaUrl: String,
  direction: Enum ['incoming', 'outgoing'],
  status: Enum ['sent', 'delivered', 'read', 'failed'],
  whatsappMessageId: String,
  timestamp: Date,
  createdAt: Date
}
```

## 🔐 Security Architecture

### Authentication & Authorization
```mermaid
graph LR
    A[Client Request] --> B[JWT Validation]
    B --> C{Valid Token?}
    C -->|Yes| D[Extract User Info]
    C -->|No| E[Return 401]
    D --> F[Check Permissions]
    F --> G{Authorized?}
    G -->|Yes| H[Process Request]
    G -->|No| I[Return 403]
```

### Security Layers
1. **Frontend Security**
   - JWT token storage
   - Route protection
   - Input validation
   - XSS prevention

2. **API Security**
   - JWT authentication
   - Rate limiting
   - CORS configuration
   - Helmet.js protection
   - Request validation

3. **Database Security**
   - MongoDB authentication
   - Data encryption
   - Connection security
   - Index optimization

## 🚀 Deployment Architecture

### Development Environment
```
📱 Development Setup:
├── Frontend: localhost:3000
├── Backend: localhost:5000
├── Database: localhost:27017
├── WhatsApp: Test API
└── Payments: Razorpay Test Mode
```

### Production Environment
```
🌐 Production Setup:
├── Frontend: Vercel/Netlify
├── Backend: Railway/Heroku
├── Database: MongoDB Atlas
├── WhatsApp: Business API
├── Payments: Razorpay Live
├── CDN: Cloudflare
└── Monitoring: New Relic
```

## 📈 Scalability Considerations

### Horizontal Scaling
- **Load Balancers**: Distribute traffic across multiple servers
- **Database Sharding**: Partition data across multiple databases
- **Microservices**: Split services into independent deployments
- **Caching**: Redis for session and data caching

### Performance Optimization
- **Database Indexing**: Optimize query performance
- **Image Optimization**: Compress and resize media files
- **API Caching**: Cache frequently accessed data
- **CDN Integration**: Serve static assets globally

## 🔄 Data Backup & Recovery

### Backup Strategy
1. **Daily Backups**: Automated MongoDB backups
2. **File Backups**: Media and document storage
3. **Configuration Backups**: Environment variables and configs
4. **Point-in-time Recovery**: Restore to specific timestamps

### Disaster Recovery
- **Multi-region Deployment**: Geographic redundancy
- **Automated Failover**: Switch to backup systems
- **Data Replication**: Real-time data synchronization
- **Recovery Testing**: Regular backup validation

## 📊 Monitoring & Analytics

### System Monitoring
- **Server Health**: CPU, memory, disk usage
- **API Performance**: Response times, error rates
- **Database Metrics**: Query performance, connections
- **User Analytics**: Feature usage, conversion rates

### Business Metrics
- **Lead Conversion**: Track sales funnel
- **Message Volume**: WhatsApp usage statistics
- **Revenue Tracking**: Subscription and payment analytics
- **User Engagement**: Feature adoption rates

---

This architecture provides a scalable, secure, and maintainable WhatsApp CRM system that can handle growing user bases and feature requirements.


                      +--------------------+
                      |  👤 User / Admin    |
                      +--------------------+
                                |
                      +--------------------+
                      |  👤 Agent           |
                      +--------------------+
                                |
                                v
               +----------------------------------+
               |    🌐 Frontend Layer (React.js)  |
               |----------------------------------|
               |  Web Application                 |
               |  ├── 📊 Dashboard                |
               |  ├── 👥 Leads Management         |
               |  ├── 💬 Messages                |
               |  ├── ⚙️ Settings                |
               |  └── 💳 Payment Gateway         |
               +----------------------------------+
                                |
                                v
         +--------------------------------------------------+
         |         🔌 Backend Layer (Node.js + Express)     |
         |--------------------------------------------------|
         |  REST API Gateway                                |
         |  ├── 🔐 Authentication Service                   |
         |  ├── 👥 Lead Management Service                  |
         |  ├── 💬 Message Service                          |
         |  ├── 💰 Payment Service                          |
         |  ├── 🔗 Webhook Handler                          |
         |  └── 🔔 Notification Service                     |
         +--------------------------------------------------+
                                |
                                v
         +--------------------------------------------------+
         |               🗄️ Database Layer (MongoDB)        |
         |--------------------------------------------------|
         |  📂 Users Collection                             |
         |  📂 Leads Collection                             |
         |  📂 Messages Collection                          |
         |  📂 Subscriptions Collection                     |
         |  📂 Auto-Replies Collection                      |
         +--------------------------------------------------+

                                |
      +-------------------------+--------------------------+
      |                         |                          |
      v                         v                          v

+-------------------+    +------------------+      +---------------------+
|  📱 WhatsApp API  |    |  💳 Razorpay API |      |  📧 Email Service    |
+-------------------+    +------------------+      +---------------------+
        |                        |                          |
        |                        |                          |
        v                        v                          v
+-------------------+    +------------------+      +---------------------+
| Webhook Handler   |    | Payment Service  |      | Notification Service|
+-------------------+    +------------------+      +---------------------+

        |
        v
+--------------------------+
| Message Service          |
|  └── Media File Uploads |
+--------------------------+
        |
        v
+-----------------------------+
|     📁 File Storage         |
|  ├── 🖼️ Media Files         |
|  └── 💾 Backup Storage      |
+-----------------------------+
