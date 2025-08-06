import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

// Load Razorpay script
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const Subscription = () => {
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const plans = [
    {
      id: 'monthly',
      name: 'Monthly Plan',
      price: 499,
      period: 'month',
      features: [
        'Unlimited auto-replies',
        '1,000 messages/month',
        'Basic analytics',
        'Email support',
        'WhatsApp integration',
        'Lead management'
      ],
      popular: false
    },
    {
      id: 'yearly',
      name: 'Yearly Plan',
      price: 4999,
      period: 'year',
      originalPrice: 5988,
      features: [
        'Unlimited auto-replies',
        '10,000 messages/month',
        'Advanced analytics',
        'Priority support',
        'WhatsApp integration',
        'Lead management',
        'Custom integrations',
        'Export data',
        'API access'
      ],
      popular: true
    }
  ];

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      
      // Fetch both user profile and subscription status
      const [profileResponse, subscriptionResponse] = await Promise.all([
        api.get('/users/profile'),
        api.get('/subscriptions/status')
      ]);
      
      setUser(profileResponse.data);
      setSubscription(subscriptionResponse.data);
    } catch (error) {
      console.error('Error fetching user data:', error);
      toast.error('Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (plan) => {
    try {
      setSelectedPlan(plan.id);
      setProcessing(true);

      // Load Razorpay script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway');
        return;
      }

      // Create order
      const orderResponse = await api.post('/subscriptions/create-order', {
        planType: plan.id,
        amount: plan.price * 100 // Convert to paisa
      });

      const { orderId, amount, currency } = orderResponse.data;

      // Razorpay options
      const options = {
        key: process.env.REACT_APP_RAZORPAY_KEY_ID || 'rzp_test_key', // Replace with your Razorpay key
        amount: amount,
        currency: currency,
        name: 'WhatsApp CRM',
        description: `${plan.name} Subscription`,
        order_id: orderId,
        handler: async (response) => {
          try {
            // Verify payment
            const verifyResponse = await api.post('/subscriptions/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            if (verifyResponse.data.success) {
              toast.success('Subscription activated successfully!');
              fetchUserData();
            } else {
              toast.error('Payment verification failed');
            }
          } catch (error) {
            console.error('Payment verification error:', error);
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        notes: {
          planType: plan.id,
          userId: user?._id
        },
        theme: {
          color: '#3B82F6'
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setSelectedPlan(null);
          }
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();

    } catch (error) {
      console.error('Error creating subscription:', error);
      toast.error('Failed to initiate payment');
    } finally {
      setProcessing(false);
      setSelectedPlan(null);
    }
  };

  const calculateSavings = (yearlyPrice, monthlyPrice) => {
    const yearlyTotal = monthlyPrice * 12;
    const savings = yearlyTotal - yearlyPrice;
    const percentage = Math.round((savings / yearlyTotal) * 100);
    return { savings, percentage };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Plan</h1>
        <p className="text-gray-600">Select the perfect plan for your WhatsApp CRM needs</p>
      </div>

      {/* Current Subscription Status */}
      {user && subscription && (
        <div className="mb-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Current Subscription</h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-3">
                <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                  subscription.status === 'active' && subscription.plan !== 'free' ? 'bg-green-100 text-green-800' :
                  subscription.plan === 'trial' ? 'bg-blue-100 text-blue-800' :
                  subscription.isExpired ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {subscription.status === 'active' && subscription.plan !== 'free' ? 'Active Subscription' :
                   subscription.plan === 'trial' ? 'Trial Period' : 
                   subscription.isExpired ? 'Expired' : 'Free Plan'}
                </span>
                {subscription.plan === 'trial' && (
                  <span className="text-sm text-gray-600">
                    {subscription.daysRemaining} days remaining
                  </span>
                )}
              </div>
              {subscription.daysRemaining && subscription.plan === 'trial' && (
                <p className="text-sm text-gray-500 mt-1">
                  Trial expires in {subscription.daysRemaining} days
                </p>
              )}
            </div>
            {subscription.status === 'active' && subscription.plan !== 'free' && (
              <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                Manage Subscription
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pricing Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {plans.map((plan) => {
          const savings = plan.originalPrice ? calculateSavings(plan.price, plans[0].price) : null;
          
          return (
            <div
              key={plan.id}
              className={`relative bg-white rounded-xl shadow-lg border-2 p-8 ${
                plan.popular ? 'border-blue-500 transform scale-105' : 'border-gray-200'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">₹{plan.price}</span>
                  <span className="text-gray-500">/{plan.period}</span>
                </div>
                
                {savings && (
                  <div className="text-center">
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                      Save ₹{savings.savings} ({savings.percentage}% off)
                    </span>
                    <p className="text-sm text-gray-500 mt-1">
                      compared to monthly billing
                    </p>
                  </div>
                )}
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center">
                    <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan)}
                disabled={processing || (subscription?.status === 'active' && subscription?.plan === plan.id)}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition duration-200 ${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {processing && selectedPlan === plan.id ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Processing...
                  </div>
                ) : subscription?.status === 'active' && subscription?.plan === plan.id ? (
                  'Current Plan'
                ) : subscription?.plan === 'trial' ? (
                  'Upgrade Now'
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* FAQ Section */}
      <div className="mt-16 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Frequently Asked Questions</h2>
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-2">Can I cancel my subscription anytime?</h3>
            <p className="text-gray-600">
              Yes, you can cancel your subscription at any time. Your access will continue until the end of your current billing period.
            </p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-2">What happens after my trial ends?</h3>
            <p className="text-gray-600">
              After your 7-day trial ends, you'll need to subscribe to continue using the service. Your data will be preserved for 30 days.
            </p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-2">Do you offer refunds?</h3>
            <p className="text-gray-600">
              We offer a 30-day money-back guarantee for all subscriptions. Contact support if you're not satisfied with our service.
            </p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-2">Can I upgrade or downgrade my plan?</h3>
            <p className="text-gray-600">
              Yes, you can upgrade or downgrade your plan at any time. Changes will be prorated and reflected in your next billing cycle.
            </p>
          </div>
        </div>
      </div>

      {/* Security Notice */}
      <div className="mt-12 max-w-2xl mx-auto">
        <div className="bg-gray-50 rounded-lg p-6 text-center">
          <div className="flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span className="text-lg font-semibold text-gray-900">Secure Payment</span>
          </div>
          <p className="text-gray-600">
            All payments are processed securely through Razorpay. Your payment information is encrypted and never stored on our servers.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Subscription;
