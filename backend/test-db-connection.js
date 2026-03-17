const mongoose = require('mongoose');
require('dotenv').config();

console.log('🔍 Testing MongoDB Connection...');
console.log('📍 MongoDB URI:', process.env.MONGODB_URI?.replace(/:[^:@]+@/, ':****@')); // Hide password

const testConnection = async () => {
    try {
        console.log('\n⏳ Attempting to connect...');
        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
            family: 4
        });

        console.log('✅ MongoDB connected successfully!');
        console.log('📊 Database:', mongoose.connection.db.databaseName);
        console.log('🔗 Connection state:', mongoose.connection.readyState);
        console.log('🌐 Host:', mongoose.connection.host);

        // Test a simple query
        const collections = await mongoose.connection.db.listCollections().toArray();
        console.log('\n📚 Collections:', collections.map(c => c.name).join(', ') || 'No collections yet');

        await mongoose.connection.close();
        console.log('\n✅ Connection test completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ MongoDB Connection Error:');
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        if (error.reason) {
            console.error('Reason:', error.reason);
        }
        process.exit(1);
    }
};

testConnection();
