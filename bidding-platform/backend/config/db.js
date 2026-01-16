const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Connecting to local MongoDB instance
        const conn = await mongoose.connect('mongodb://127.0.0.1:27017/bidding_platform');

        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.log(`DB COnnection Error: ${error.message}`);
        console.error(error);
        // process.exit(1); 
    }
};

module.exports = connectDB;