# Razorpay Integration Setup Guide

## 🎯 Overview

This guide will walk you through setting up Razorpay payment integration for your WhatsApp CRM system.

## 📋 Prerequisites

1. **Razorpay Account**: Create an account at [razorpay.com](https://razorpay.com)
2. **Business Verification**: Complete KYC for live payments
3. **Domain Setup**: Required for webhook URLs

## 🔑 Step 1: Get Razorpay Credentials

### Test Mode (Development)
1. Login to Razorpay Dashboard
2. Go to **Settings** → **API Keys**
3. Generate **Test Key ID** and **Test Key Secret**
4. Copy these values to your `.env` file:

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxx
RAZORPAY_KEY_SECRET=your_test_secret_key
```

### Live Mode (Production)
1. Complete business verification
2. Generate **Live Key ID** and **Live Key Secret**
3. Replace test keys with live keys

## 🔗 Step 2: Configure Webhooks

### Create Webhook Endpoint
1. Go to **Settings** → **Webhooks**
2. Click **Add New Webhook**
3. Enter webhook URL: `https://yourdomain.com/api/subscriptions/webhook`
4. Select events:
   - `payment.captured`
   - `payment.failed`
   - `subscription.cancelled`
   - `subscription.completed`

### Generate Webhook Secret
1. Generate a webhook secret
2. Add to `.env` file:

```env
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

## 💰 Step 3: Configure Payment Plans

Update your `.env` file with plan amounts (in paise):

```env
# Monthly plan: ₹499 = 49900 paise
MONTHLY_PLAN_AMOUNT=49900

# Yearly plan: ₹4999 = 499900 paise  
YEARLY_PLAN_AMOUNT=499900

# Trial period in days
TRIAL_DAYS=7
```

## 🧪 Step 4: Test Payment Integration

### Test with Razorpay Test Cards

Use these test card details:

```
Card Number: 4111 1111 1111 1111
Expiry: Any future date
CVV: Any 3 digits
```

### Test Payment Flow

1. **Start the server**: `npm start`
2. **Create a user account**:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com", 
    "password": "password123",
    "businessName": "Test Business"
  }'
```

3. **Start trial**:
```bash
curl -X POST http://localhost:5000/api/subscriptions/trial \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

4. **Create payment order**:
```bash
curl -X POST http://localhost:5000/api/subscriptions/create-order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"planType": "monthly"}'
```

## 🎨 Frontend Integration Example

```html
<!-- Include Razorpay script -->
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>

<script>
async function initiatePayment(planType) {
  try {
    // Create order
    const orderResponse = await fetch('/api/subscriptions/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ planType })
    });
    
    const orderData = await orderResponse.json();
    
    // Razorpay options
    const options = {
      key: orderData.key,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'WhatsApp CRM',
      description: `${planType} Plan Subscription`,
      order_id: orderData.orderId,
      handler: async function(response) {
        // Verify payment
        const verifyResponse = await fetch('/api/subscriptions/verify-payment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`
          },
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            planType: planType
          })
        });
        
        if (verifyResponse.ok) {
          alert('Payment successful! Subscription activated.');
          window.location.reload();
        }
      },
      prefill: {
        name: 'Customer Name',
        email: 'customer@example.com',
        contact: '+919876543210'
      },
      theme: {
        color: '#25D366'
      }
    };
    
    const rzp = new Razorpay(options);
    rzp.open();
  } catch (error) {
    console.error('Payment initiation failed:', error);
  }
}
</script>
```

## 🛡️ Security Best Practices

### 1. Environment Variables
Never expose secrets in frontend code:
```env
# ✅ Correct - Backend only
RAZORPAY_KEY_SECRET=secret_key

# ❌ Never expose secrets
# Don't put key_secret in frontend
```

### 2. Signature Verification
Always verify payment signatures:
```javascript
// Our backend already implements this
const isValid = razorpayService.verifyPaymentSignature(
  orderId, paymentId, signature
);
```

### 3. Webhook Security
Verify webhook signatures:
```javascript
// Our webhook handler verifies signatures
const isValidWebhook = razorpayService.verifyWebhookSignature(
  body, signature
);
```

## 📊 Payment Plans Configuration

### Trial Plan
- **Duration**: 7 days
- **Price**: Free
- **Features**: Limited (5 auto-replies, 50 leads, 1 agent)

### Monthly Plan (₹499)
- **Duration**: 30 days
- **Price**: ₹499
- **Features**: Enhanced (20 auto-replies, 500 leads, 3 agents)

### Yearly Plan (₹4,999)
- **Duration**: 365 days  
- **Price**: ₹4,999 (Save ₹999)
- **Features**: Premium (50 auto-replies, 2000 leads, 10 agents)

## 🔄 Subscription Lifecycle

### 1. New User Flow
```
Register → Start Trial → Use for 7 days → Purchase Plan
```

### 2. Payment Flow
```
Select Plan → Create Order → Pay → Verify → Activate Subscription
```

### 3. Renewal Flow
```
Plan Expires → Notification → Renew → Continue Service
```

## 🚨 Error Handling

### Common Payment Errors
1. **Invalid API Keys**: Check credentials
2. **Webhook Failures**: Verify URL and secret
3. **Payment Failures**: Handle gracefully in frontend
4. **Signature Mismatch**: Check secret keys

### Error Responses
```json
{
  "success": false,
  "error": "Payment verification failed",
  "code": "PAYMENT_FAILED"
}
```

## 📈 Analytics & Monitoring

### Track Key Metrics
- Payment success rate
- Plan conversion rates
- Trial to paid conversion
- Monthly recurring revenue

### Razorpay Dashboard
Monitor payments, refunds, and disputes in Razorpay dashboard.

## 🔧 Troubleshooting

### Issue: Payment order creation fails
**Solution**: Check Razorpay API keys and network connectivity

### Issue: Webhook not receiving events
**Solution**: Verify webhook URL is publicly accessible and using HTTPS

### Issue: Payment verification fails
**Solution**: Ensure signature verification logic matches Razorpay's documentation

## 📞 Support

For Razorpay-specific issues:
- [Razorpay Documentation](https://razorpay.com/docs)
- [Razorpay Support](https://razorpay.com/support)

For integration issues:
- Check server logs
- Verify environment variables
- Test with Razorpay test credentials first

---

## ✅ Quick Setup Checklist

- [ ] Created Razorpay account
- [ ] Generated API keys
- [ ] Configured webhook URL
- [ ] Set environment variables
- [ ] Tested payment flow
- [ ] Implemented frontend integration
- [ ] Verified webhook handling
- [ ] Tested subscription activation
- [ ] Set up error monitoring
- [ ] Configured production keys (for live)
