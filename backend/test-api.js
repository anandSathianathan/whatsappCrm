import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

// Test user registration
async function testRegistration() {
  try {
    console.log('🧪 Testing user registration...');
    
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      businessName: 'Test Business',
      businessType: 'clinic',
      phone: '+919876543210'
    };

    const response = await axios.post(`${BASE_URL}/auth/register`, userData);
    console.log('✅ Registration successful:', response.data.message);
    
    return response.data.token;
  } catch (error) {
    console.error('❌ Registration failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test login
async function testLogin() {
  try {
    console.log('🧪 Testing user login...');
    
    const loginData = {
      email: 'test@example.com',
      password: 'password123'
    };

    const response = await axios.post(`${BASE_URL}/auth/login`, loginData);
    console.log('✅ Login successful:', response.data.message);
    
    return response.data.token;
  } catch (error) {
    console.error('❌ Login failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test subscription status
async function testSubscriptionStatus(token) {
  try {
    console.log('🧪 Testing subscription status...');
    
    const response = await axios.get(`${BASE_URL}/subscriptions/status`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Subscription status:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('❌ Subscription status failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test starting trial
async function testStartTrial(token) {
  try {
    console.log('🧪 Testing start trial...');
    
    const response = await axios.post(`${BASE_URL}/subscriptions/trial`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Trial started:', response.data.message);
    return response.data;
  } catch (error) {
    console.error('❌ Start trial failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test creating payment order
async function testCreatePaymentOrder(token) {
  try {
    console.log('🧪 Testing create payment order...');
    
    const response = await axios.post(`${BASE_URL}/subscriptions/create-order`, {
      planType: 'monthly'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Payment order created:', {
      orderId: response.data.orderId,
      amount: response.data.amount,
      currency: response.data.currency,
      planType: response.data.planType
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Create payment order failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test auto-reply creation
async function testCreateAutoReply(token) {
  try {
    console.log('🧪 Testing auto-reply creation...');
    
    const autoReplyData = {
      name: 'Welcome Message',
      trigger: 'first-message',
      response: 'Welcome to our business! How can we help you today?',
      priority: 1
    };

    const response = await axios.post(`${BASE_URL}/auto-replies`, autoReplyData, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Auto-reply created:', response.data.message);
    return response.data.autoReply;
  } catch (error) {
    console.error('❌ Auto-reply creation failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Test lead creation
async function testCreateLead(token) {
  try {
    console.log('🧪 Testing lead creation...');
    
    const leadData = {
      phone: '+919876543210',
      name: 'John Doe',
      email: 'john@example.com',
      source: 'whatsapp',
      status: 'new',
      priority: 'high',
      tags: ['new-customer', 'interested'],
      notes: 'Interested in our services'
    };

    const response = await axios.post(`${BASE_URL}/leads`, leadData, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Lead created:', response.data.message);
    return response.data.lead;
  } catch (error) {
    console.error('❌ Lead creation failed:', error.response?.data?.message || error.message);
    return null;
  }
}

// Main test function
async function runTests() {
  console.log('🚀 Starting WhatsApp CRM Backend Tests\n');
  
  // Test registration (or get existing token)
  let token = await testRegistration();
  
  // If registration fails (user exists), try login
  if (!token) {
    token = await testLogin();
  }
  
  if (!token) {
    console.error('❌ Cannot proceed without authentication token');
    return;
  }
  
  console.log('\n📋 Running authenticated tests...\n');
  
  // Test subscription status
  await testSubscriptionStatus(token);
  
  // Test starting trial
  await testStartTrial(token);
  
  // Test subscription status after trial
  await testSubscriptionStatus(token);
  
  // Test creating payment order (this won't charge, just creates order)
  await testCreatePaymentOrder(token);
  
  // Test auto-reply creation
  await testCreateAutoReply(token);
  
  // Test lead creation
  await testCreateLead(token);
  
  console.log('\n✅ All tests completed!');
}

// Run tests
runTests().catch(console.error);
