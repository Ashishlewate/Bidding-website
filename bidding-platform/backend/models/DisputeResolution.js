const mongoose = require('mongoose');

const DisputeSchema = new mongoose.Schema({
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    auctionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    // Dispute Details
    category: { 
        type: String, 
        enum: ['item-not-received', 'item-not-as-described', 'quality-issue', 'payment-issue', 'other'],
        required: true 
    },
    description: { type: String, required: true },
    
    // Evidence
    buyerEvidence: [{ url: String, type: String }], // photos/docs
    sellerEvidence: [{ url: String, type: String }],
    
    // Status
    status: { 
        type: String, 
        enum: ['open', 'buyer-appealed', 'seller-responded', 'under-review', 'resolved', 'closed'],
        default: 'open'
    },
    
    // Resolution
    resolution: {
        type: String,
        enum: ['refund', 'replacement', 'partial-refund', 'no-action', 'pending'],
        default: 'pending'
    },
    refundAmount: { type: Number, default: 0 },
    
    // Admin Review
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    adminNotes: String,
    
    // Timeline
    createdAt: { type: Date, default: Date.now },
    responseDeadline: Date,
    resolvedAt: Date,
    
    // Appeal
    appeal: {
        appealedBy: String, // 'buyer' or 'seller'
        reason: String,
        appealedAt: Date,
        status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
    }
});

module.exports = mongoose.model('Dispute', DisputeSchema);
