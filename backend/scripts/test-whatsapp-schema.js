import mongoose from 'mongoose';
import Message from '../models/Message.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testWhatsAppDataSchema() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp-crm');
    console.log('✅ Connected to MongoDB');

    // Create a test message with whatsappData as object
    const testMessage = new Message({
      conversationId: 'test_conversation_123',
      from: '+1234567890',
      to: '+9876543210',
      content: 'Test message for schema validation',
      type: 'text',
      direction: 'outbound',
      status: 'sent',
      assignedTo: new mongoose.Types.ObjectId(),
      whatsappData: {
        type: 'text',
        wamid: 'wamid.test123456789',
        wa_id: '1234567890',
        profile_name: 'Test User',
        timestamp: '1634567890'
      }
    });

    // Try to save the message
    const savedMessage = await testMessage.save();
    console.log('✅ Test message saved successfully!');
    console.log('📝 Message ID:', savedMessage._id);
    console.log('📊 WhatsApp Data:', JSON.stringify(savedMessage.whatsappData, null, 2));

    // Clean up the test message
    await Message.findByIdAndDelete(savedMessage._id);
    console.log('🧹 Test message cleaned up');

    console.log('🎉 Schema test completed successfully - whatsappData is working as object!');
    
  } catch (error) {
    console.error('❌ Schema test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the test
testWhatsAppDataSchema();
