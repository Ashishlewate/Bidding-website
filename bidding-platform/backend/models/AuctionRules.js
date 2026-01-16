const mongoose = require('mongoose');

const AuctionRulesSchema = new mongoose.Schema({
    // Fraud Detection Rules
    suspiciousBiddingPatterns: {
        maxBidsPerUserPerAuction: { type: Number, default: 100 },
        maxBidsPerMinute: { type: Number, default: 10 },
        minBidIncrementPercentage: { type: Number, default: 5 }, // 5% minimum increase
        preventSniping: { type: Boolean, default: true },
        autoExtendIfBidInLastMinutes: { type: Number, default: 5 }
    },
    
    // User Verification Requirements
    buyerRequirements: {
        minAccountAgeDays: { type: Number, default: 1 },
        emailVerified: { type: Boolean, default: true },
        phoneVerified: { type: Boolean, default: true },
        minimumReputation: { type: Number, default: 0 }
    },
    
    sellerRequirements: {
        minAccountAgeDays: { type: Number, default: 7 },
        emailVerified: { type: Boolean, default: true },
        phoneVerified: { type: Boolean, default: true },
        businessVerification: { type: Boolean, default: false },
        bankAccountVerified: { type: Boolean, default: false },
        minimumReputation: { type: Number, default: 0 }
    },
    
    // Payment & Escrow Rules
    escrowSettings: {
        holdPercentage: { type: Number, default: 100 }, // 100% until delivery
        releaseOnDelivery: { type: Boolean, default: true },
        autoReleaseAfterDays: { type: Number, default: 3 }
    },
    
    // Bid Validation Rules
    bidValidation: {
        rejectIfPriceDeviation: { type: Number, default: 40 }, // reject if 40% above reserve
        flagIfQuickBids: { type: Boolean, default: true },
        flagIfSuspiciousPaymentMethod: { type: Boolean, default: true }
    },
    
    // Geographic & Category Rules
    categoryRestrictions: [{
        category: String,
        maxPriceLimit: Number,
        requiresVerification: Boolean,
        requiresInsurance: Boolean
    }],
    
    // Automatic Actions on Rule Violation
    onViolation: {
        type: String,
        enum: ['warn', 'suspend', 'reject-bid', 'block-user'],
        default: 'warn'
    },
    
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AuctionRules', AuctionRulesSchema);
