const mongoose = require('mongoose');

// ===== ESCROW WALLET SYSTEM =====
const EscrowWalletSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    // Escrow details
    amount: { type: Number, required: true },
    status: {
        type: String,
        enum: ['HELD', 'RELEASED_TO_SELLER', 'REFUNDED_TO_BUYER', 'DISPUTED'],
        default: 'HELD'
    },
    
    // Timeline
    heldAt: { type: Date, default: Date.now },
    releasedAt: Date,
    refundedAt: Date,
    
    // Delivery confirmation
    deliveryConfirmed: { type: Boolean, default: false },
    deliveryConfirmedAt: Date,
    deliveryProofUrl: String,
    
    // Auto-release (7 days after delivery)
    autoReleaseDate: Date,
    autoReleased: { type: Boolean, default: false },
    
    // Dispute
    isDisputed: { type: Boolean, default: false },
    disputeReason: String,
    
    // Notes
    adminNotes: String,
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// ===== SELLER STRIKE SYSTEM =====
const SellerStrikeSchema = new mongoose.Schema({
    sellerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    // Strike details
    strikes: [{
        reason: {
            type: String,
            enum: ['FAKE_PRODUCT', 'DELAYED_DELIVERY', 'NO_DELIVERY', 'POOR_QUALITY', 'DISPUTE_LOST', 'FRAUD_ATTEMPT'],
            required: true
        },
        auctionId: mongoose.Schema.Types.ObjectId,
        description: String,
        issuedBy: mongoose.Schema.Types.ObjectId, // admin
        issuedAt: { type: Date, default: Date.now },
        severity: {
            type: String,
            enum: ['MINOR', 'MAJOR', 'CRITICAL'],
            default: 'MAJOR'
        }
    }],
    
    totalStrikes: { type: Number, default: 0 },
    
    // Status
    isBanned: { type: Boolean, default: false },
    bannedAt: Date,
    bannedReason: String,
    
    // Warning system
    warningCount: { type: Number, default: 0 },
    lastWarningAt: Date,
    
    // Auto-ban at 3 strikes
    autobanTriggered: { type: Boolean, default: false },
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Method to add strike
SellerStrikeSchema.methods.addStrike = function(reason, auctionId, description, severity = 'MAJOR') {
    this.strikes.push({
        reason,
        auctionId,
        description,
        severity,
        issuedAt: new Date()
    });
    
    this.totalStrikes += 1;
    
    // Auto-ban at 3 strikes
    if (this.totalStrikes >= 3) {
        this.isBanned = true;
        this.bannedAt = new Date();
        this.bannedReason = '3 strikes reached - automatic ban';
        this.autobanTriggered = true;
    }
    
    this.updatedAt = new Date();
};

// ===== BUYER COMMITMENT FEE =====
const BuyerCommitmentFeeSchema = new mongoose.Schema({
    buyerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    // Fee details
    feeAmount: { type: Number, default: 99 }, // ₹99 entry fee
    status: {
        type: String,
        enum: ['PENDING', 'PAID', 'REFUNDED', 'FORFEITED'],
        default: 'PENDING'
    },
    
    // Refund conditions
    isRefundable: { type: Boolean, default: true },
    refundedAt: Date,
    
    // Forfeit if fake bidder
    isFakeBidder: { type: Boolean, default: false },
    forfeitedAt: Date,
    forfeitReason: String,
    
    // Won auction = refund
    wonAuction: { type: Boolean, default: false },
    autoRefunded: { type: Boolean, default: false },
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// ===== AUCTION INTELLIGENCE =====
const AuctionIntelligenceSchema = new mongoose.Schema({
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    // Smart bid suggestion
    suggestedNextBid: { type: Number, default: 0 },
    bidIncrement: { type: Number, default: 100 },
    
    // Bid heat indicator
    bidHeat: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'INTENSE'],
        default: 'LOW'
    },
    bidHeatScore: { type: Number, default: 0 }, // 0-100
    
    // Category risk
    categoryRisk: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH'],
        default: 'MEDIUM'
    },
    categoryRiskLabel: String,
    
    // Competition metrics
    totalBidders: { type: Number, default: 0 },
    averageBidIncrement: { type: Number, default: 0 },
    bidsInLastMinute: { type: Number, default: 0 },
    
    // Live viewers
    currentViewers: { type: Number, default: 0 },
    viewerHistory: [{
        timestamp: Date,
        count: Number
    }],
    
    // Seller online status
    sellerOnline: { type: Boolean, default: false },
    sellerLastSeen: Date,
    
    updatedAt: { type: Date, default: Date.now }
});

// Calculate bid heat
AuctionIntelligenceSchema.methods.calculateBidHeat = function() {
    let score = 0;
    
    // Factor 1: Number of bidders
    score += Math.min(this.totalBidders * 5, 30);
    
    // Factor 2: Bids in last minute
    score += Math.min(this.bidsInLastMinute * 10, 40);
    
    // Factor 3: Viewers
    score += Math.min(this.currentViewers * 2, 30);
    
    this.bidHeatScore = Math.min(score, 100);
    
    // Set heat level
    if (this.bidHeatScore < 25) this.bidHeat = 'LOW';
    else if (this.bidHeatScore < 50) this.bidHeat = 'MEDIUM';
    else if (this.bidHeatScore < 75) this.bidHeat = 'HIGH';
    else this.bidHeat = 'INTENSE';
    
    return this.bidHeat;
};

module.exports = {
    EscrowWallet: mongoose.model('EscrowWallet', EscrowWalletSchema),
    SellerStrike: mongoose.model('SellerStrike', SellerStrikeSchema),
    BuyerCommitmentFee: mongoose.model('BuyerCommitmentFee', BuyerCommitmentFeeSchema),
    AuctionIntelligence: mongoose.model('AuctionIntelligence', AuctionIntelligenceSchema)
};
