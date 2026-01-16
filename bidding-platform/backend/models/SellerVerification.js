const mongoose = require('mongoose');

const SellerVerificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    
    // Verification Status
    verificationStatus: { 
        type: String, 
        enum: ['pending', 'verified', 'failed'], 
        default: 'pending' 
    },
    
    // Business Details
    businessName: String,
    businessRegistration: String,
    taxId: String,
    businessAddress: String,
    businessPhone: String,
    
    // Document Verification
    idProof: { url: String, verified: Boolean, uploadedAt: Date },
    addressProof: { url: String, verified: Boolean, uploadedAt: Date },
    businessLicense: { url: String, verified: Boolean, uploadedAt: Date },
    
    // Trust Metrics
    totalAuctions: { type: Number, default: 0 },
    successfulAuctions: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    avgSellerRating: { type: Number, default: 0 },
    responseTime: { type: Number, default: 0 }, // in hours
    
    // Badges & Achievements
    badges: [String], // e.g., ['trusted-seller', 'fast-shipping', 'premium']
    
    // Compliance
    lastComplianceCheck: Date,
    complianceScore: { type: Number, default: 100 }, // 0-100
    warnings: [{ reason: String, date: Date, resolved: Boolean }],
    
    // Escrow Setup
    bankAccount: {
        accountHolderName: String,
        accountNumber: String,
        ifscCode: String,
        verified: { type: Boolean, default: false }
    },
    
    verifiedAt: Date,
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('SellerVerification', SellerVerificationSchema);
