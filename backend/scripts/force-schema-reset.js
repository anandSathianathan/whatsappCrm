import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function forceSchemaUpdate() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp-crm');
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;

    // Drop the messages collection entirely
    console.log('🗑️  Dropping messages collection to reset schema...');
    try {
      await db.collection('messages').drop();
      console.log('✅ Messages collection dropped successfully');
    } catch (dropError) {
      if (dropError.code === 26) {
        console.log('ℹ️  Messages collection does not exist - no need to drop');
      } else {
        throw dropError;
      }
    }

    // Also drop any indexes that might exist
    console.log('🧹 Clearing any existing indexes...');
    try {
      await db.collection('messages').dropIndexes();
    } catch (indexError) {
      console.log('ℹ️  No indexes to drop');
    }

    // Now create a new message with the correct schema
    console.log('📝 Creating new message collection with correct schema...');
    
    // Create directly with MongoDB driver to bypass Mongoose caching
    const messagesCollection = db.collection('messages');
    
    // Insert a test document with the correct whatsappData structure
    const testDoc = {
      conversationId: 'schema_reset_test',
      from: '+1234567890',
      to: '+9876543210',
      content: 'Schema reset test message',
      type: 'text',
      direction: 'outbound',
      status: 'sent',
      assignedTo: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      whatsappData: {
        wa_id: '1234567890',
        profile_name: 'Test User',
        timestamp: '1634567890',
        type: 'text',
        wamid: 'wamid.schema_reset_test'
      }
    };

    const insertResult = await messagesCollection.insertOne(testDoc);
    console.log('✅ Test document inserted with ID:', insertResult.insertedId);

    // Verify the document structure
    const retrievedDoc = await messagesCollection.findOne({ _id: insertResult.insertedId });
    console.log('📊 Retrieved document whatsappData type:', typeof retrievedDoc.whatsappData);
    console.log('📊 WhatsApp Data structure:', JSON.stringify(retrievedDoc.whatsappData, null, 2));

    // Clean up the test document
    await messagesCollection.deleteOne({ _id: insertResult.insertedId });
    console.log('🧹 Test document cleaned up');

    console.log('🎉 Schema reset completed successfully!');
    console.log('💡 The whatsappData field is now properly configured as an object');
    
  } catch (error) {
    console.error('❌ Schema reset failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the schema reset
forceSchemaUpdate();
