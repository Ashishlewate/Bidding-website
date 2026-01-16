const mongoose = require('mongoose');

const WatchlistSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    auctionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
    
    // Tracking
    addedAt: { type: Date, default: Date.now },
    priceAlert: {
        enabled: { type: Boolean, default: false },
        targetPrice: Number,
        alertSent: { type: Boolean, default: false }
    },
    
    // Engagement
    viewCount: { type: Number, default: 0 },
    lastViewedAt: Date,
    
    // Bidding History
    highestBidAmount: Number,
    isCurrentHighestBidder: Boolean,
    
    // Notifications
    notifyOnOutbid: { type: Boolean, default: true },
    notifyOnAuctionEnding: { type: Boolean, default: true },
    
    status: {
        type: String,
        enum: ['watching', 'won', 'lost', 'expired'],
        default: 'watching'
    }
});

// Composite index
WatchlistSchema.index({ userId: 1, auctionId: 1 }, { unique: true });

module.exports = mongoose.model('Watchlist', WatchlistSchema);
