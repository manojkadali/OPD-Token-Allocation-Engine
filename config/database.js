const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const options = {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        };

        const conn = await mongoose.connect(process.env.MONGODB_URI, options);

        console.log(`[SUCCESS] MongoDB Connected: ${conn.connection.host}`);
        console.log(`[DATABASE] Database: ${conn.connection.name}`);

        // Handle connection events
        mongoose.connection.on('error', (err) => {
            console.error('[ERROR] MongoDB connection error:', err);
        });

        mongoose.connection.on('disconnected', () => {
            console.warn('[WARNING] MongoDB disconnected');
        });

        // Graceful shutdown
        process.on('SIGINT', async () => {
            await mongoose.connection.close();
            console.log('MongoDB connection closed through app termination');
            process.exit(0);
        });

        return conn;
    } catch (error) {
        console.error('[ERROR] Error connecting to MongoDB:', error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
