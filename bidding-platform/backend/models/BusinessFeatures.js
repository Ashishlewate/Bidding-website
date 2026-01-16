const mongoose = require('mongoose');

const PlatformFeeSchema = new mongoose.Schema({
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    finalPrice: { type: Number, required: true },
    
    // SELLER FEES
    sellerFees: {
        commissionPercentage: { type: Number, default: 5 }, // 5% of final price
        commissionAmount: Number,
        platformFeePercentage: { type: Number, default: 2 }, // 2% platform fee
        platformFeeAmount: Number,
        totalSellerFees: Number
    },
    
    // BUYER FEES
    buyerFees: {
        deliveryCharges: { type: Number, default: 0 },
        gstPercentage: { type: Number, default: 18 }, // 18% GST
        gstAmount: Number,
        buyerProtectionFee: { type: Number, default: 99 }, // flat fee
        totalBuyerFees: Number
    },
    
    // PLATFORM REVENUE
    platformRevenue: {
        sellerCommission: Number,
        platformFee: Number,
        buyerProtectionFee: Number,
        totalRevenue: Number
    },
    
    // BREAKDOWN FOR SELLER
    sellerPayment: {
        grossAmount: { type: Number }, // final price
        totalDeductions: Number,
        netAmount: Number, // what seller gets
        breakdown: String // detailed breakdown
    },
    
    // BREAKDOWN FOR BUYER
    buyerPayment: {
        itemCost: Number,
        deliveryCharges: Number,
        taxes: Number,
        buyerProtectionFee: Number,
        totalCost: Number
    },
    
    // Payment status
    status: {
        type: String,
        enum: ['PENDING', 'PROCESSED', 'PAID_TO_SELLER', 'REFUNDED'],
        default: 'PENDING'
    },
    
    transactionId: String,
    paidAt: Date,
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Calculate all fees
PlatformFeeSchema.methods.calculateFees = function() {
    const price = this.finalPrice;
    
    // SELLER FEES
    this.sellerFees.commissionAmount = (price * this.sellerFees.commissionPercentage) / 100;
    this.sellerFees.platformFeeAmount = (price * this.sellerFees.platformFeePercentage) / 100;
    this.sellerFees.totalSellerFees = this.sellerFees.commissionAmount + this.sellerFees.platformFeeAmount;
    
    // BUYER FEES
    this.buyerFees.gstAmount = (price * this.buyerFees.gstPercentage) / 100;
    this.buyerFees.totalBuyerFees = this.buyerFees.gstAmount + this.buyerFees.deliveryCharges + this.buyerFees.buyerProtectionFee;
    
    // PLATFORM REVENUE
    this.platformRevenue.sellerCommission = this.sellerFees.commissionAmount;
    this.platformRevenue.platformFee = this.sellerFees.platformFeeAmount;
    this.platformRevenue.buyerProtectionFee = this.buyerFees.buyerProtectionFee;
    this.platformRevenue.totalRevenue = this.platformRevenue.sellerCommission + this.platformRevenue.platformFee + this.platformRevenue.buyerProtectionFee;
    
    // SELLER PAYMENT
    this.sellerPayment.grossAmount = price;
    this.sellerPayment.totalDeductions = this.sellerFees.totalSellerFees;
    this.sellerPayment.netAmount = price - this.sellerFees.totalSellerFees;
    this.sellerPayment.breakdown = `Gross: ₹${price} - Commission: ₹${this.sellerFees.commissionAmount} - Platform Fee: ₹${this.sellerFees.platformFeeAmount} = Net: ₹${this.sellerPayment.netAmount}`;
    
    // BUYER PAYMENT
    this.buyerPayment.itemCost = price;
    this.buyerPayment.taxes = this.buyerFees.gstAmount;
    this.buyerPayment.buyerProtectionFee = this.buyerFees.buyerProtectionFee;
    this.buyerPayment.totalCost = price + this.buyerFees.totalBuyerFees;
    
    return {
        sellerGets: this.sellerPayment.netAmount,
        buyerPays: this.buyerPayment.totalCost,
        platformEarns: this.platformRevenue.totalRevenue
    };
};

const FeaturedAuctionBoostSchema = new mongoose.Schema({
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
    
    // Boost tier
    boostTier: {
        type: String,
        enum: ['NONE', 'SILVER', 'GOLD', 'PLATINUM'],
        default: 'NONE'
    },
    
    // Pricing
    boostCost: { type: Number, default: 0 },
    boostCostPerDay: Number,
    
    // Duration
    startDate: Date,
    endDate: Date,
    durationDays: { type: Number, default: 0 },
    isActive: { type: Boolean, default: false },
    
    // Features by tier
    features: {
        isOnHomePage: { type: Boolean, default: false },
        homePagePosition: { type: Number, default: 0 }, // rank position
        isHighlighted: { type: Boolean, default: false }, // red border/glow
        highlightColor: String, // #00ff88 for gold, #7000ff for platinum
        isVIP: { type: Boolean, default: false },
        vipBadge: String // "PREMIUM", "FEATURED", etc
    },
    
    // Performance metrics
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    conversionRate: { type: Number, default: 0 },
    
    // Admin notes
    notes: String,
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Activate boost
FeaturedAuctionBoostSchema.methods.activateBoost = function(tier = 'GOLD', durationDays = 7) {
    this.boostTier = tier;
    this.startDate = new Date();
    this.endDate = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
    this.durationDays = durationDays;
    this.isActive = true;
    
    // Set features based on tier
    if (tier === 'SILVER') {
        this.boostCostPerDay = 99;
        this.features.isHighlighted = true;
        this.features.highlightColor = '#ffff00';
        this.features.isOnHomePage = false;
    } else if (tier === 'GOLD') {
        this.boostCostPerDay = 299;
        this.features.isOnHomePage = true;
        this.features.homePagePosition = 3;
        this.features.isHighlighted = true;
        this.features.highlightColor = '#00ff88';
        this.features.vipBadge = 'FEATURED';
    } else if (tier === 'PLATINUM') {
        this.boostCostPerDay = 599;
        this.features.isOnHomePage = true;
        this.features.homePagePosition = 1;
        this.features.isHighlighted = true;
        this.features.highlightColor = '#7000ff';
        this.features.isVIP = true;
        this.features.vipBadge = 'VIP AUCTION';
    }
    
    this.boostCost = this.boostCostPerDay * durationDays;
};

module.exports = {
    PlatformFee: mongoose.model('PlatformFee', PlatformFeeSchema),
    FeaturedAuctionBoost: mongoose.model('FeaturedAuctionBoost', FeaturedAuctionBoostSchema)
};
