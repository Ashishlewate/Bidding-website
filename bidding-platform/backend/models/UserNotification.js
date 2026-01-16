const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    // Notification Type
    type: { 
        type: String, 
        enum: [
            'outbid', 
            'auction-ending', 
            'auction-won', 
            'auction-lost',
            'payment-received',
            'delivery-confirmed',
            'rating-received',
            'dispute-opened',
            'seller-verified',
            'new-watchlist-item',
            'price-alert',
            'chat-message',
            'system-alert'
        ],
        required: true 
    },
    
    // Content
    title: String,
    message: String,
    icon: String, // emoji or icon type
    
    // Reference
    auctionId: mongoose.Schema.Types.ObjectId,
    orderId: mongoose.Schema.Types.ObjectId,
    fromUserId: mongoose.Schema.Types.ObjectId,
    
    // Status
    read: { type: Boolean, default: false },
    readAt: Date,
    actionUrl: String, // link to relevant page
    
    // Urgency
    priority: { 
        type: String, 
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium'
    },
    
    // Delivery
    deliveredVia: [String], // 'email', 'push', 'in-app'
    deliveredAt: Date,
    
    expiresAt: Date, // auto-delete after X days
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('UserNotification', NotificationSchema);
