const mongoose = require('mongoose');

// ===== NOTIFICATION SYSTEM =====
const NotificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    type: {
        type: String,
        enum: [
            'OUTBID',
            'AUCTION_ENDING',
            'AUCTION_WON',
            'AUCTION_LOST',
            'SELLER_REPLIED',
            'DELIVERY_UPDATE',
            'PAYMENT_RECEIVED',
            'DISPUTE_OPENED',
            'ADMIN_ALERT',
            'SUSPICIOUS_ACTIVITY',
            'BID_SPIKE',
            'STRIKE_ISSUED'
        ],
        required: true
    },
    
    title: { type: String, required: true },
    message: { type: String, required: true },
    
    // Related entities
    auctionId: mongoose.Schema.Types.ObjectId,
    bidId: mongoose.Schema.Types.ObjectId,
    orderId: mongoose.Schema.Types.ObjectId,
    
    // Priority
    priority: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
        default: 'MEDIUM'
    },
    
    // Status
    isRead: { type: Boolean, default: false },
    readAt: Date,
    
    // Silent admin alerts
    isAdminAlert: { type: Boolean, default: false },
    adminOnly: { type: Boolean, default: false },
    
    // Actions
    actionUrl: String,
    actionLabel: String,
    
    createdAt: { type: Date, default: Date.now },
    expiresAt: Date
});

// ===== TRANSACTION RECEIPT =====
const TransactionReceiptSchema = new mongoose.Schema({
    receiptNumber: {
        type: String,
        unique: true,
        required: true
    },
    
    auctionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Auction',
        required: true
    },
    
    buyerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    sellerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    // Bill breakdown
    itemPrice: { type: Number, required: true },
    platformFee: { type: Number, default: 0 },
    deliveryCharges: { type: Number, default: 0 },
    gst: { type: Number, default: 0 },
    gstPercentage: { type: Number, default: 18 },
    
    // Totals
    subtotal: Number,
    totalAmount: Number,
    
    // Seller payout
    sellerReceives: Number,
    platformEarns: Number,
    
    // Payment details
    paymentMethod: String,
    paymentId: String,
    paidAt: Date,
    
    // Status
    status: {
        type: String,
        enum: ['PENDING', 'PAID', 'COMPLETED', 'REFUNDED'],
        default: 'PENDING'
    },
    
    // PDF
    pdfUrl: String,
    pdfGenerated: { type: Boolean, default: false },
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Generate receipt number
TransactionReceiptSchema.pre('save', function(next) {
    if (!this.receiptNumber) {
        this.receiptNumber = 'RCP' + Date.now() + Math.floor(Math.random() * 1000);
    }
    
    // Calculate totals
    this.gst = (this.itemPrice * this.gstPercentage) / 100;
    this.subtotal = this.itemPrice + this.deliveryCharges;
    this.totalAmount = this.subtotal + this.gst + this.platformFee;
    
    // Seller receives (item price - platform cuts)
    const sellerCommission = (this.itemPrice * 5) / 100; // 5%
    this.sellerReceives = this.itemPrice - sellerCommission - this.platformFee;
    this.platformEarns = sellerCommission + this.platformFee;
    
    next();
});

// ===== DEMO MODE =====
const DemoModeSchema = new mongoose.Schema({
    isActive: { type: Boolean, default: false },
    
    // Fake data config
    fakeBidders: [{
        name: String,
        email: String,
        avatar: String
    }],
    
    fakeAuctions: [{
        productName: String,
        startingPrice: Number,
        currentBid: Number,
        totalBids: Number
    }],
    
    // Stats simulation
    simulatedStats: {
        totalBids: { type: Number, default: 2847 },
        auctionsCompleted: { type: Number, default: 542 },
        fraudPrevented: { type: Number, default: 87 },
        revenueSimulated: { type: Number, default: 842000 }
    },
    
    // Auto-bid simulation
    autoBidEnabled: { type: Boolean, default: false },
    autoBidIntervalSeconds: { type: Number, default: 30 },
    
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = {
    Notification: mongoose.model('Notification', NotificationSchema),
    TransactionReceipt: mongoose.model('TransactionReceipt', TransactionReceiptSchema),
    DemoMode: mongoose.model('DemoMode', DemoModeSchema)
};
