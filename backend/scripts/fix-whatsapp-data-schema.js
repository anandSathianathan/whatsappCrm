import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function fixWhatsAppDataSchema() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp-crm');
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const messagesCollection = db.collection('messages');

    // Check if the collection exists
    const collections = await db.listCollections({ name: 'messages' }).toArray();
    if (collections.length === 0) {
      console.log('ℹ️  Messages collection does not exist yet - no migration needed');
      process.exit(0);
    }

    console.log('🔍 Checking messages collection schema...');

    // Find messages with whatsappData as string (problematic ones)
    const problematicMessages = await messagesCollection.find({
      whatsappData: { $type: "string" }
    }).toArray();

    console.log(`📊 Found ${problematicMessages.length} messages with string whatsappData`);

    // Convert string whatsappData to object
    let convertedCount = 0;
    for (const message of problematicMessages) {
      try {
        let parsedData = null;
        if (message.whatsappData && typeof message.whatsappData === 'string') {
          try {
            parsedData = JSON.parse(message.whatsappData);
          } catch (parseError) {
            console.log(`⚠️  Could not parse whatsappData for message ${message._id}: ${message.whatsappData}`);
            // Set to null if can't parse
            parsedData = null;
          }
        }

        await messagesCollection.updateOne(
          { _id: message._id },
          { $set: { whatsappData: parsedData } }
        );
        convertedCount++;
      } catch (updateError) {
        console.error(`❌ Error updating message ${message._id}:`, updateError);
      }
    }

    console.log(`✅ Converted ${convertedCount} messages`);

    // Remove any messages with null messageId to fix duplicate key issue
    console.log('🧹 Cleaning up duplicate null messageId entries...');
    
    // Find all messages with null messageId
    const nullMessageIdMessages = await messagesCollection.find({
      messageId: null
    }).sort({ createdAt: 1 }).toArray();

    console.log(`📊 Found ${nullMessageIdMessages.length} messages with null messageId`);

    // Keep only the first one, delete the rest
    if (nullMessageIdMessages.length > 1) {
      const messagesToKeep = nullMessageIdMessages[0];
      const messagesToDelete = nullMessageIdMessages.slice(1);
      
      const deleteResult = await messagesCollection.deleteMany({
        _id: { $in: messagesToDelete.map(m => m._id) }
      });
      
      console.log(`🗑️  Deleted ${deleteResult.deletedCount} duplicate messages`);
    }

    console.log('🎉 Schema migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the migration
fixWhatsAppDataSchema();
