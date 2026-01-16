const mongoose = require('mongoose');

const AuctionAuditLogSchema = new mongoose.Schema({
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    // Auction info
    productName: String,
    productCategory: String,
    sellerEmail: String,
    
    // Comprehensive timeline
    events: [{
        timestamp: { type: Date, default: Date.now },
        eventType: {
            type: String,
            enum: ['CREATED', 'STARTED', 'BID_PLACED', 'BID_UPDATED', 'EXTENDED', 'ENDED', 'WINNER_SELECTED', 'CANCELLED', 'FRAUD_FLAG'],
            required: true
        },
        bidderEmail: String,
        bidderId: mongoose.Schema.Types.ObjectId,
        bidAmount: Number,
        previousBidAmount: Number,
        ipAddress: String,
        deviceFingerprint: String,
        userAgent: String,
        bidConfidenceScore: Number,
        isShadowBid: { type: Boolean, default: false },
        description: String
    }],
    
    // Bid history
    totalBids: { type: Number, default: 0 },
    totalExtensions: { type: Number, default: 0 },
    uniqueBidders: { type: Number, default: 0 },
    suspiciousBidCount: { type: Number, default: 0 },
    shadowBidCount: { type: Number, default: 0 },
    
    // Final state
    finalWinner: {
        userId: mongoose.Schema.Types.ObjectId,
        email: String,
        bidAmount: Number
    },
    
    // Fraud indicators
    fraudScore: { type: Number, default: 0 },
    flaggedForReview: { type: Boolean, default: false },
    reviewNotes: String,
    
    // Timestamps
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Add method to log event
AuctionAuditLogSchema.methods.logEvent = function(eventData) {
    this.events.push({
        ...eventData,
        timestamp: new Date()
    });
    
    // Update counters
    if (eventData.eventType === 'BID_PLACED') {
        this.totalBids += 1;
    } else if (eventData.eventType === 'EXTENDED') {
        this.totalExtensions += 1;
    }
    
    if (eventData.isShadowBid) {
        this.shadowBidCount += 1;
    }
    
    this.updatedAt = new Date();
};

// Export PDF
AuctionAuditLogSchema.methods.generatePDFData = function() {
    return {
        auctionId: this.auctionId,
        productName: this.productName,
        sellerEmail: this.sellerEmail,
        totalBids: this.totalBids,
        uniqueBidders: this.uniqueBidders,
        totalExtensions: this.totalExtensions,
        fraudScore: this.fraudScore,
        events: this.events.map(e => ({
            time: e.timestamp.toLocaleString(),
            type: e.eventType,
            bidder: e.bidderEmail || 'System',
            amount: e.bidAmount || '-',
            confidenceScore: e.bidConfidenceScore || '-',
            shadowBid: e.isShadowBid ? '(Shadow)' : ''
        })),
        finalWinner: this.finalWinner.email,
        finalAmount: this.finalWinner.bidAmount,
        generatedAt: new Date().toLocaleString()
    };
};

module.exports = mongoose.model('AuctionAuditLog', AuctionAuditLogSchema);
