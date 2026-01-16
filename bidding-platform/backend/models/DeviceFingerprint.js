const mongoose = require('mongoose');

const DeviceFingerprintSchema = new mongoose.Schema({
    fingerprint: {
        type: String,
        required: true,
        unique: true
    },
    
    // Device info
    userAgent: String,
    browserFingerprint: String,
    ipAddress: String,
    timezone: String,
    language: String,
    platform: String,
    
    // Associated accounts
    associatedAccounts: [{
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        email: String,
        addedAt: { type: Date, default: Date.now }
    }],
    
    // Activity metrics
    totalAuctions: { type: Number, default: 0 },
    totalBids: { type: Number, default: 0 },
    isSuspicious: { type: Boolean, default: false },
    
    // Fraud detection
    multipleAccountsDetected: { type: Boolean, default: false },
    accountsCount: { type: Number, default: 1 },
    silentlyRestricted: { type: Boolean, default: false },
    
    // Timestamps
    firstSeen: { type: Date, default: Date.now },
    lastSeen: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('DeviceFingerprint', DeviceFingerprintSchema);
