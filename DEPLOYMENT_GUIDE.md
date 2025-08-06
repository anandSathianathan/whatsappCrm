# WhatsApp CRM - Project Structure & Deployment Guide

## 📁 Project Structure

```
whatsapp-crm/
├── 📁 models/                 # MongoDB schemas
│   ├── User.js               # User & authentication
│   ├── Subscription.js       # Subscription & payments
│   ├── Lead.js               # Lead management
│   ├── Message.js            # Message storage
│   └── AutoReply.js          # Auto-reply rules
│
├── 📁 routes/                 # API endpoints
│   ├── auth.js               # Authentication routes
│   ├── subscriptions.js      # Razorpay integration
│   ├── users.js              # User management
│   ├── leads.js              # Lead management
│   ├── messages.js           # Message handling
│   ├── autoReplies.js        # Auto-reply CRUD
│   └── whatsapp.js           # WhatsApp webhooks
│
├── 📁 services/               # Business logic
│   └── razorpayService.js    # Razorpay integration
│
├── 📁 middleware/             # Express middleware
│   └── auth.js               # Authentication & authorization
│
├── 📁 utils/                  # Utility functions
│   └── jwt.js                # JWT token handling
│
├── 📄 server.js              # Main server file
├── 📄 package.json           # Dependencies
├── 📄 .env                   # Environment variables
├── 📄 .gitignore             # Git ignore rules
├── 📄 README.md              # Project overview
├── 📄 API_DOCUMENTATION.md   # Complete API docs
├── 📄 RAZORPAY_SETUP.md      # Payment setup guide
└── 📄 test-api.js            # API testing script
```

## 🚀 Deployment Options

### Option 1: Railway (Recommended)
```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login to Railway
railway login

# 3. Initialize project
railway init

# 4. Deploy
railway up
```

**Environment Variables in Railway:**
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/whatsapp-crm
JWT_SECRET=your_production_jwt_secret
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxx
RAZORPAY_KEY_SECRET=your_live_secret
WHATSAPP_API_TOKEN=your_whatsapp_token
```

### Option 2: Render
```bash
# 1. Connect GitHub repository
# 2. Set build command: npm install
# 3. Set start command: npm start
# 4. Add environment variables
```

### Option 3: Heroku
```bash
# 1. Install Heroku CLI
# 2. Create app
heroku create whatsapp-crm-backend

# 3. Set environment variables
heroku config:set NODE_ENV=production
heroku config:set MONGODB_URI=your_mongodb_uri

# 4. Deploy
git push heroku main
```

### Option 4: DigitalOcean App Platform
```bash
# 1. Connect GitHub repository
# 2. Configure app spec
# 3. Set environment variables
# 4. Deploy
```

## 📊 Database Setup

### MongoDB Atlas (Recommended)
1. Create account at [mongodb.com](https://cloud.mongodb.com)
2. Create new cluster
3. Create database user
4. Whitelist IP addresses (0.0.0.0/0 for all)
5. Get connection string
6. Update MONGODB_URI in environment

### Local MongoDB (Development)
```bash
# Install MongoDB
# Windows: Download from mongodb.com
# macOS: brew install mongodb-community
# Ubuntu: sudo apt install mongodb

# Start MongoDB
mongod

# Connection string
MONGODB_URI=mongodb://localhost:27017/whatsapp-crm
```

## 🔐 Environment Configuration

### Development (.env)
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/whatsapp-crm
JWT_SECRET=dev_jwt_secret_change_in_production
FRONTEND_URL=http://localhost:3000

# Razorpay Test Credentials
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxx
RAZORPAY_KEY_SECRET=test_secret_key
RAZORPAY_WEBHOOK_SECRET=test_webhook_secret

# WhatsApp Test Setup
WHATSAPP_API_TOKEN=test_token
WHATSAPP_WEBHOOK_VERIFY_TOKEN=test_verify_token
WHATSAPP_PHONE_NUMBER_ID=test_phone_id

# Plan Configuration
TRIAL_DAYS=7
MONTHLY_PLAN_AMOUNT=49900
YEARLY_PLAN_AMOUNT=499900
```

### Production (.env.production)
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/whatsapp-crm
JWT_SECRET=super_secure_jwt_secret_256_bits_minimum
FRONTEND_URL=https://your-frontend-domain.com

# Razorpay Live Credentials
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxx
RAZORPAY_KEY_SECRET=live_secret_key
RAZORPAY_WEBHOOK_SECRET=live_webhook_secret

# WhatsApp Production Setup
WHATSAPP_API_TOKEN=live_token
WHATSAPP_WEBHOOK_VERIFY_TOKEN=live_verify_token
WHATSAPP_PHONE_NUMBER_ID=live_phone_id
```

## 🛡️ Security Checklist

### Environment Security
- [ ] Use strong JWT secrets (256-bit minimum)
- [ ] Never commit .env files to git
- [ ] Use different secrets for dev/prod
- [ ] Rotate secrets regularly

### API Security
- [ ] Enable CORS with specific origins
- [ ] Use HTTPS in production
- [ ] Implement rate limiting
- [ ] Validate all inputs
- [ ] Use helmet for security headers

### Database Security
- [ ] Use MongoDB Atlas with authentication
- [ ] Restrict IP access
- [ ] Use connection string with credentials
- [ ] Enable MongoDB encryption at rest

### Payment Security
- [ ] Use Razorpay live keys only in production
- [ ] Verify all payment signatures
- [ ] Implement webhook signature verification
- [ ] Never expose secret keys to frontend

## 📊 Monitoring & Logging

### Application Monitoring
```javascript
// Add to server.js for production monitoring
if (process.env.NODE_ENV === 'production') {
  // Add monitoring service like New Relic, Datadog, etc.
  console.log('Production monitoring enabled');
}
```

### Error Tracking
```javascript
// Add error tracking service
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  // Send to error tracking service (Sentry, Rollbar, etc.)
  if (process.env.NODE_ENV === 'production') {
    // errorTrackingService.captureException(err);
  }
  
  res.status(500).json({ message: 'Internal server error' });
});
```

### Health Checks
```javascript
// Already implemented in server.js
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});
```

## 🔄 CI/CD Pipeline

### GitHub Actions Example
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
    
    - name: Install dependencies
      run: npm install
    
    - name: Run tests
      run: npm test
    
    - name: Deploy to Railway
      run: railway up
      env:
        RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

## 📈 Scaling Considerations

### Performance Optimization
- Implement Redis for session storage
- Add database indexing for frequently queried fields
- Use CDN for static assets
- Implement API response caching

### Load Balancing
- Use multiple server instances
- Implement horizontal scaling
- Add load balancer (nginx, AWS ALB)

### Database Scaling
- Use MongoDB replica sets
- Implement read replicas for read-heavy operations
- Consider database sharding for very large datasets

## 🧪 Testing Strategy

### Unit Tests
```bash
# Install testing dependencies
npm install --save-dev jest supertest

# Run tests
npm test
```

### Integration Tests
```bash
# Test API endpoints
node test-api.js

# Test payment integration
# (Use Razorpay test mode)
```

### Load Testing
```bash
# Install k6 or artillery
npm install -g artillery

# Run load tests
artillery run load-test.yml
```

## 📞 Support & Maintenance

### Backup Strategy
- Automated daily database backups
- Environment variable backup
- Code repository backup (GitHub)

### Update Strategy
- Regular dependency updates
- Security patch management
- Database migration planning

### Monitoring Alerts
- Server downtime alerts
- High error rate alerts
- Database connection failures
- Payment processing failures

## 🚀 Production Deployment Steps

### 1. Pre-deployment Checklist
- [ ] Environment variables configured
- [ ] Database setup complete
- [ ] Razorpay account verified
- [ ] WhatsApp Business API approved
- [ ] SSL certificate ready
- [ ] Domain configured

### 2. Deploy Backend
```bash
# Method 1: Railway
railway login
railway init
railway up

# Method 2: Manual deployment
git clone <repository>
npm install --production
npm start
```

### 3. Configure Webhooks
```bash
# Set Razorpay webhook URL
https://your-domain.com/api/subscriptions/webhook

# Set WhatsApp webhook URL
https://your-domain.com/api/whatsapp/webhook
```

### 4. Test Production
```bash
# Health check
curl https://your-domain.com/health

# API test
curl https://your-domain.com/api/subscriptions/plans

# Payment test (use test cards)
# WhatsApp test (send test message)
```

### 5. Go Live
- [ ] Switch to live Razorpay keys
- [ ] Configure live WhatsApp credentials
- [ ] Update frontend URLs
- [ ] Monitor for 24-48 hours
- [ ] Setup alerting and monitoring

## 🎯 Success Metrics

### Technical Metrics
- API response time < 200ms
- Uptime > 99.9%
- Error rate < 0.1%
- Database query time < 50ms

### Business Metrics
- User registration rate
- Trial to paid conversion
- Monthly recurring revenue
- Customer churn rate

---

## 📝 Quick Commands

```bash
# Start development server
npm run dev

# Start production server  
npm start

# Run API tests
node test-api.js

# Check health
curl http://localhost:5000/health

# View logs (Railway)
railway logs

# Database backup
mongodump --uri="mongodb+srv://..."

# Update dependencies
npm update
```

This comprehensive backend provides a solid foundation for your WhatsApp CRM with Razorpay integration. The modular structure makes it easy to extend and maintain as your business grows.
