import Razorpay from 'razorpay';
import crypto from 'crypto';

class RazorpayService {
  constructor() {
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  // Create a payment order
  async createOrder(amount, currency = 'INR', receipt, notes = {}) {
    try {
      const options = {
        amount: amount * 100, // Razorpay expects amount in smallest currency unit (paise)
        currency,
        receipt,
        notes
      };

      const order = await this.razorpay.orders.create(options);
      return { success: true, order };
    } catch (error) {
      console.error('Razorpay create order error:', error);
      return { success: false, error: error.message };
    }
  }

  // Create a subscription
  async createSubscription(planId, totalCount, customerId, notes = {}) {
    try {
      const options = {
        plan_id: planId,
        total_count: totalCount,
        customer_id: customerId,
        notes
      };

      const subscription = await this.razorpay.subscriptions.create(options);
      return { success: true, subscription };
    } catch (error) {
      console.error('Razorpay create subscription error:', error);
      return { success: false, error: error.message };
    }
  }

  // Create a customer
  async createCustomer(name, email, contact, notes = {}) {
    try {
      const options = {
        name,
        email,
        contact,
        notes
      };

      const customer = await this.razorpay.customers.create(options);
      return { success: true, customer };
    } catch (error) {
      console.error('Razorpay create customer error:', error);
      return { success: false, error: error.message };
    }
  }

  // Create a subscription plan
  async createPlan(period, interval, amount, currency = 'INR', notes = {}) {
    try {
      const options = {
        period,
        interval,
        item: {
          name: 'WhatsApp CRM Subscription',
          amount: amount * 100,
          currency,
          description: 'WhatsApp CRM monthly/yearly subscription'
        },
        notes
      };

      const plan = await this.razorpay.plans.create(options);
      return { success: true, plan };
    } catch (error) {
      console.error('Razorpay create plan error:', error);
      return { success: false, error: error.message };
    }
  }

  // Verify payment signature
  verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature) {
    try {
      const body = razorpayOrderId + '|' + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      return expectedSignature === razorpaySignature;
    } catch (error) {
      console.error('Payment signature verification error:', error);
      return false;
    }
  }

  // Verify webhook signature
  verifyWebhookSignature(body, signature) {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
        .update(JSON.stringify(body))
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Webhook signature verification error:', error);
      return false;
    }
  }

  // Get payment details
  async getPayment(paymentId) {
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return { success: true, payment };
    } catch (error) {
      console.error('Get payment error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get subscription details
  async getSubscription(subscriptionId) {
    try {
      const subscription = await this.razorpay.subscriptions.fetch(subscriptionId);
      return { success: true, subscription };
    } catch (error) {
      console.error('Get subscription error:', error);
      return { success: false, error: error.message };
    }
  }

  // Cancel subscription
  async cancelSubscription(subscriptionId, cancelAtCycleEnd = false) {
    try {
      const subscription = await this.razorpay.subscriptions.cancel(subscriptionId, {
        cancel_at_cycle_end: cancelAtCycleEnd
      });
      return { success: true, subscription };
    } catch (error) {
      console.error('Cancel subscription error:', error);
      return { success: false, error: error.message };
    }
  }

  // Refund payment
  async createRefund(paymentId, amount, notes = {}) {
    try {
      const options = {
        amount: amount * 100, // Amount in paise
        notes
      };

      const refund = await this.razorpay.payments.refund(paymentId, options);
      return { success: true, refund };
    } catch (error) {
      console.error('Create refund error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get predefined plan amounts
  getPlanAmounts() {
    return {
      monthly: parseInt(process.env.MONTHLY_PLAN_AMOUNT) || 49900, // ₹499 in paise
      yearly: parseInt(process.env.YEARLY_PLAN_AMOUNT) || 499900   // ₹4999 in paise
    };
  }

  // Calculate trial end date
  getTrialEndDate() {
    const trialDays = parseInt(process.env.TRIAL_DAYS) || 7;
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + trialDays);
    return endDate;
  }

  // Calculate subscription end date
  getSubscriptionEndDate(planType) {
    const endDate = new Date();
    if (planType === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (planType === 'yearly') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }
    return endDate;
  }
}

export default new RazorpayService();
