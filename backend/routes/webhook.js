import express from 'express';
import crypto from 'crypto';

const router = express.Router();

// WhatsApp webhook verification
router.get('/', (req, res) => {
  try {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    // Check if a token and mode were sent
    if (mode && token) {
      // Check the mode and token sent are correct
      if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
        // Respond with 200 OK and challenge token from the request
        console.log('Webhook verified successfully!');
        res.status(200).send(challenge);
      } else {
        // Respond with '403 Forbidden' if verify tokens do not match
        console.log('Webhook verification failed - token mismatch');
        res.sendStatus(403);
      }
    } else {
      console.log('Webhook verification failed - missing mode or token');
      res.sendStatus(400);
    }
  } catch (error) {
    console.error('Webhook verification error:', error);
    res.sendStatus(500);
  }
});

// WhatsApp webhook for receiving messages
router.post('/', (req, res) => {
  try {
    const body = req.body;

    // Check if this is a WhatsApp webhook event
    if (body.object) {
      if (body.object === 'whatsapp_business_account') {
        // Process the webhook data
        console.log('Received WhatsApp webhook:', JSON.stringify(body, null, 2));
        
        // Send a 200 OK response
        res.status(200).send('EVENT_RECEIVED');
      } else {
        // Not a WhatsApp webhook
        res.sendStatus(404);
      }
    } else {
      res.sendStatus(400);
    }
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.sendStatus(500);
  }
});

// Razorpay webhook for payment events
router.post('/razorpay', (req, res) => {
  try {
    const webhookSignature = req.headers['x-razorpay-signature'];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    
    if (!webhookSecret) {
      console.error('Razorpay webhook secret not configured');
      return res.sendStatus(400);
    }

    // Verify webhook signature
    const body = JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (webhookSignature !== expectedSignature) {
      console.error('Razorpay webhook signature verification failed');
      return res.sendStatus(400);
    }

    const event = req.body.event;
    console.log('Received Razorpay webhook:', event);

    // Process different payment events
    switch (event) {
      case 'payment.captured':
        // Handle successful payment
        console.log('Payment captured:', req.body.payload.payment.entity);
        break;
      case 'payment.failed':
        // Handle failed payment
        console.log('Payment failed:', req.body.payload.payment.entity);
        break;
      case 'subscription.charged':
        // Handle subscription charge
        console.log('Subscription charged:', req.body.payload.subscription.entity);
        break;
      default:
        console.log('Unhandled Razorpay event:', event);
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    res.sendStatus(500);
  }
});

export default router;
