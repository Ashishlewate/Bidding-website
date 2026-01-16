const mongoose = require('mongoose');

const BidConfidenceScoreSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    
    // Account metrics
    accountAge: { type: Number, default: 0 }, // days
    totalAuctionsWon: { type: Number, default: 0 },
    totalBidsPlaced: { type: Number, default: 0 },
    successRate: { type: Number, default: 0 }, // percentage 0-100
    
    // Payment metrics
    failedPayments: { type: Number, default: 0 },
    totalTransactions: { type: Number, default: 0 },
    paymentSuccessRate: { type: Number, default: 100 },
    
    // Dispute metrics
    totalDisputes: { type: Number, default: 0 },
    resolvedDisputes: { type: Number, default: 0 },
    disputeRate: { type: Number, default: 0 }, // percentage
    
    // Device fingerprint
    deviceFingerprints: [{
        fingerprint: String,
        lastSeen: { type: Date, default: Date.now },
        auctionsCount: { type: Number, default: 1 }
    }],
    
    // Fraud flags
    fraudFlags: { type: Number, default: 0 },
    suspiciousActivity: { type: Boolean, default: false },
    
    // FINAL CONFIDENCE SCORE (0-100)
    confidenceScore: { type: Number, default: 50 },
    
    // Risk level
    riskLevel: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
        default: 'MEDIUM'
    },
    
    // Restrictions if needed
    bidRestrictions: {
        maxBidLimit: { type: Number, default: 1000000 },
        bidDelaySeconds: { type: Number, default: 0 }, // shadow bidding delay
        isShadowBidder: { type: Boolean, default: false }, // bid doesn't count
        isBlacklisted: { type: Boolean, default: false }
    },
    
    lastUpdated: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Calculate confidence score based on metrics
BidConfidenceScoreSchema.methods.calculateConfidenceScore = function() {
    let score = 50; // base score
    
    // Account age boost (max +20)
    const ageBoost = Math.min(this.accountAge / 30, 20);
    
    // Success rate boost (max +25)
    const successBoost = (this.successRate / 100) * 25;
    
    // Payment history boost (max +20)
    const paymentBoost = (this.paymentSuccessRate / 100) * 20;
    
    // Dispute penalty (max -30)
    const disputePenalty = Math.min(this.disputeRate * 30, 30);
    
    // Fraud penalty (max -40)
    const fraudPenalty = this.fraudFlags * 5; // 5 points per flag
    
    score = score + ageBoost + successBoost + paymentBoost - disputePenalty - fraudPenalty;
    score = Math.max(0, Math.min(100, score)); // clamp 0-100
    
    // Determine risk level
    if (score >= 80) this.riskLevel = 'LOW';
    else if (score >= 60) this.riskLevel = 'MEDIUM';
    else if (score >= 40) this.riskLevel = 'HIGH';
    else this.riskLevel = 'CRITICAL';
    
    // Apply restrictions based on score
    if (score < 40) {
        this.bidRestrictions.isShadowBidder = true; // bids don't count
        this.bidRestrictions.bidDelaySeconds = 60;
        this.bidRestrictions.maxBidLimit = 50000;
    } else if (score < 60) {
        this.bidRestrictions.bidDelaySeconds = 30;
        this.bidRestrictions.maxBidLimit = 500000;
    } else {
        this.bidRestrictions.isShadowBidder = false;
        this.bidRestrictions.bidDelaySeconds = 0;
        this.bidRestrictions.maxBidLimit = 1000000;
    }
    
    this.confidenceScore = score;
    this.updatedAt = new Date();
    return score;
};

// Record failed payment
BidConfidenceScoreSchema.methods.recordFailedPayment = function() {
    this.failedPayments += 1;
    this.fraudFlags += 1;
    if (this.totalTransactions > 0) {
        this.paymentSuccessRate = ((this.totalTransactions - this.failedPayments) / this.totalTransactions) * 100;
    }
    return this.calculateConfidenceScore();
};

// Record successful transaction
BidConfidenceScoreSchema.methods.recordSuccessfulTransaction = function() {
    this.totalTransactions += 1;
    if (this.failedPayments === 0) {
        this.paymentSuccessRate = 100;
    } else {
        this.paymentSuccessRate = ((this.totalTransactions - this.failedPayments) / this.totalTransactions) * 100;
    }
    return this.calculateConfidenceScore();
};

// Record won auction
BidConfidenceScoreSchema.methods.recordWonAuction = function() {
    this.totalAuctionsWon += 1;
    if (this.totalBidsPlaced > 0) {
        this.successRate = (this.totalAuctionsWon / this.totalBidsPlaced) * 100;
    }
    return this.calculateConfidenceScore();
};

// Record dispute
BidConfidenceScoreSchema.methods.recordDispute = function() {
    this.totalDisputes += 1;
    this.fraudFlags += 2;
    if (this.totalAuctionsWon > 0) {
        this.disputeRate = (this.totalDisputes / this.totalAuctionsWon) * 100;
    }
    return this.calculateConfidenceScore();
};

module.exports = mongoose.model('BidConfidenceScore', BidConfidenceScoreSchema);
