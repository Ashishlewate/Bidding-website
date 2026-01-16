const mongoose = require('mongoose');

const AuctionAntiSnipingSchema = new mongoose.Schema({
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    // Anti-sniping config
    isEnabled: { type: Boolean, default: true },
    extensionTimeSeconds: { type: Number, default: 15 },
    sniperThresholdSeconds: { type: Number, default: 30 }, // if bid within 30 sec of end
    
    // Extension tracking
    totalExtensions: { type: Number, default: 0 },
    maxExtensionsAllowed: { type: Number, default: 10 },
    
    extensionHistory: [{
        triggeredBy: mongoose.Schema.Types.ObjectId, // bidder who caused extension
        triggerTime: Date,
        newEndTime: Date,
        previousEndTime: Date
    }],
    
    // Final state
    originalEndTime: Date,
    finalEndTime: Date,
    totalExtensionTime: { type: Number, default: 0 }, // seconds
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const SellerPriceBandSchema = new mongoose.Schema({
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    sellerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    // Price band
    minimumAcceptablePrice: { type: Number, required: true },
    expectedHighPrice: { type: Number, required: true },
    
    // What buyers see
    visibleMinimum: { type: Boolean, default: false }, // show min to buyers?
    visibleMaximum: { type: Boolean, default: false }, // show max to buyers?
    
    // Outcome tracking
    auctionEndedPrice: Number,
    wasPriceAcceptable: Boolean,
    sellerAcceptedPrice: { type: Boolean, default: false },
    
    // Notes
    sellerNotes: String,
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const BidHistoryReplaySchema = new mongoose.Schema({
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    // Timeline replay data
    bids: [{
        order: Number,
        timestamp: Date,
        bidderEmail: String,
        bidderId: mongoose.Schema.Types.ObjectId,
        amount: Number,
        confidenceScore: Number,
        deviceLocation: String,
        ipAddress: String,
        relativeTimeToEnd: String, // "5m 30s remaining"
    }],
    
    // Key moments
    firstBid: {
        time: Date,
        bidder: String,
        amount: Number
    },
    
    lastBid: {
        time: Date,
        bidder: String,
        amount: Number
    },
    
    largestJump: {
        from: Number,
        to: Number,
        jump: Number,
        bidder: String,
        time: Date
    },
    
    warMoment: {
        startTime: Date,
        endTime: Date,
        bidCount: Number,
        topBidders: [String]
    },
    
    // Metadata
    auctionDuration: String,
    totalBidCount: Number,
    averageTimeBetweenBids: String,
    
    createdAt: { type: Date, default: Date.now }
});

module.exports = {
    AuctionAntiSniping: mongoose.model('AuctionAntiSniping', AuctionAntiSnipingSchema),
    SellerPriceBand: mongoose.model('SellerPriceBand', SellerPriceBandSchema),
    BidHistoryReplay: mongoose.model('BidHistoryReplay', BidHistoryReplaySchema)
};
