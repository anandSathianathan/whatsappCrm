import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function resetMessageCollection() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp-crm');
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;

    // Check if messages collection exists
    const collections = await db.listCollections({ name: 'messages' }).toArray();
    
    if (collections.length > 0) {
      console.log('🗑️  Dropping existing messages collection...');
      await db.collection('messages').drop();
      console.log('✅ Messages collection dropped');
    } else {
      console.log('ℹ️  Messages collection does not exist');
    }

    // Now import and create the Message model to establish the correct schema
    const Message = (await import('../models/Message.js')).default;
    
    // Create a test document to establish the collection with correct schema
    console.log('📝 Creating test message to establish correct schema...');
    const testMessage = new Message({
      conversationId: 'schema_test_123',
      from: '+1234567890',
      to: '+9876543210',
      content: 'Schema establishment test',
      type: 'text',
      direction: 'outbound',
      status: 'sent',
      assignedTo: new mongoose.Types.ObjectId(),
      whatsappData: {
        type: 'text',
        wamid: 'wamid.schema_test_123',
        wa_id: '1234567890',
        profile_name: 'Schema Test',
        timestamp: '1634567890'
      }
    });

    const savedMessage = await testMessage.save();
    console.log('✅ Test message saved with correct schema!');
    console.log('📊 WhatsApp Data type:', typeof savedMessage.whatsappData);
    console.log('📊 WhatsApp Data:', JSON.stringify(savedMessage.whatsappData, null, 2));

    // Clean up the test message
    await Message.findByIdAndDelete(savedMessage._id);
    console.log('🧹 Test message cleaned up');

    console.log('🎉 Message collection reset successfully with correct schema!');
    
  } catch (error) {
    console.error('❌ Collection reset failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the reset
resetMessageCollection();
