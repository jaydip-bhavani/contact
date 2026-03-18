const mongoose = require('mongoose');

/**
 * MongoDB Connection Configuration
 * Handles connection, reconnection, and error handling
 */

const connectDB = async () => {
  try {
    // MongoDB connection string
    // For local MongoDB: mongodb://localhost:27017/contact_form_db
    // For MongoDB Atlas: mongodb+srv://user:password@cluster.mongodb.net/database
    
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/contact_form_db';

    // Connect to MongoDB with options
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      retryWrites: true,
      w: 'majority'
    });

    console.log('✓ MongoDB connected successfully!');
    console.log(`✓ Database: ${mongoose.connection.name}`);
    console.log(`✓ Host: ${mongoose.connection.host}`);
    console.log(`✓ Port: ${mongoose.connection.port}`);

    // Connection event listeners
    mongoose.connection.on('connected', () => {
      console.log('✓ Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
      console.error('✗ Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠ Mongoose disconnected from MongoDB');
    });

    return mongoose.connection;

  } catch (error) {
    console.error('✗ MongoDB connection failed:', error.message);
    console.error('✗ Make sure MongoDB is running!');
    console.error('✗ Commands to start MongoDB:');
    console.error('  - Windows: mongod or net start MongoDB');
    console.error('  - Mac: brew services start mongodb-community');
    console.error('  - Linux: sudo systemctl start mongodb');
    console.error('\n✓ Retrying in 5 seconds...\n');
    
    // Retry connection after 5 seconds
    setTimeout(connectDB, 5000);
  }
};

module.exports = connectDB;
