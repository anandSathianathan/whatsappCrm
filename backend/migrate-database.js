import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Lead from './models/Lead.js';

dotenv.config();

async function migrateDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp-crm');
    console.log('✅ Connected to MongoDB');

    // Get the collection
    const collection = mongoose.connection.db.collection('leads');

    // Drop the problematic index if it exists
    try {
      await collection.dropIndex('whatsappNumber_1_userId_1');
      console.log('✅ Dropped old whatsappNumber_1_userId_1 index');
    } catch (error) {
      console.log('ℹ️ Old index whatsappNumber_1_userId_1 does not exist or already dropped');
    }

    // Drop other potentially problematic indexes
    try {
      await collection.dropIndex('whatsappNumber_1_assignedTo_1');
      console.log('✅ Dropped old whatsappNumber_1_assignedTo_1 index');
    } catch (error) {
      console.log('ℹ️ Old index whatsappNumber_1_assignedTo_1 does not exist');
    }

    // Find and update leads that have phone but no whatsappNumber
    const leadsWithoutWhatsappNumber = await Lead.find({
      phone: { $exists: true, $ne: null },
      $or: [
        { whatsappNumber: { $exists: false } },
        { whatsappNumber: null }
      ]
    });

    console.log(`📊 Found ${leadsWithoutWhatsappNumber.length} leads to update`);

    // Update leads to have whatsappNumber field
    for (const lead of leadsWithoutWhatsappNumber) {
      lead.whatsappNumber = lead.phone;
      await lead.save();
      console.log(`✅ Updated lead ${lead._id}: ${lead.name} - ${lead.phone}`);
    }

    // Remove any leads with null whatsappNumber and null assignedTo that might be causing conflicts
    const problematicLeads = await Lead.find({
      $or: [
        { whatsappNumber: null, assignedTo: null },
        { whatsappNumber: { $exists: false }, assignedTo: null }
      ]
    });

    if (problematicLeads.length > 0) {
      console.log(`🗑️ Found ${problematicLeads.length} problematic leads with null values`);
      
      for (const lead of problematicLeads) {
        if (!lead.whatsappNumber && !lead.assignedTo) {
          console.log(`🗑️ Deleting problematic lead: ${lead._id} - ${lead.name || 'No name'}`);
          await Lead.findByIdAndDelete(lead._id);
        }
      }
    }

    // Create the new indexes (this will be handled by the model, but let's ensure they exist)
    await Lead.createIndexes();
    console.log('✅ Created new indexes');

    // Show final statistics
    const totalLeads = await Lead.countDocuments();
    const leadsWithWhatsapp = await Lead.countDocuments({ whatsappNumber: { $exists: true, $ne: null } });
    
    console.log('\n📊 Migration Summary:');
    console.log(`Total leads: ${totalLeads}`);
    console.log(`Leads with WhatsApp numbers: ${leadsWithWhatsapp}`);
    console.log('✅ Database migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
  }
}

// Run migration
migrateDatabase();
