const SellerVerification = require('../models/SellerVerification');
const User = require('../models/User');
// const Reputation = require('../models/Reputation'); // Removed unused model

// Seller Trust & Verification System
exports.initiateSellersVerification = async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Check if already verified
        const existingVerification = await SellerVerification.findOne({ userId });
        if (existingVerification?.verificationStatus === 'verified') {
            return res.status(400).json({ message: 'Already verified' });
        }
        
        const verification = new SellerVerification({
            userId,
            verificationStatus: 'pending',
            complianceScore: 100
        });
        
        await verification.save();
        res.json({
            message: 'Verification initiated',
            verification
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Submit verification documents
exports.submitVerificationDocuments = async (req, res) => {
    try {
        const { businessName, taxId, businessRegistration } = req.body;
        const userId = req.user.id;
        
        const verification = await SellerVerification.findOne({ userId });
        if (!verification) {
            return res.status(404).json({ message: 'Verification not found' });
        }
        
        verification.businessName = businessName;
        verification.taxId = taxId;
        verification.businessRegistration = businessRegistration;
        
        // Simulate document upload (in real scenario, upload to S3/cloud)
        verification.idProof = {
            url: '/uploads/id-proof.pdf',
            verified: false,
            uploadedAt: new Date()
        };
        
        await verification.save();
        
        res.json({
            message: 'Documents submitted for review',
            verification
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get seller trust score & badges
exports.getSellerTrustProfile = async (req, res) => {
    try {
        const { sellerId } = req.params;
        
        const seller = await User.findById(sellerId).select('username email');
        const verification = await SellerVerification.findOne({ userId: sellerId });
        // const reputation = await Reputation.findOne({ userId: sellerId }); // Removed unused variable
        
        if (!verification) {
            return res.status(404).json({ message: 'Seller not verified' });
        }
        
        // Calculate badges
        const badges = [];
        if (verification.successfulAuctions >= 100) badges.push('century-seller');
        if (verification.avgSellerRating >= 4.8) badges.push('excellence');
        if (verification.responseTime <= 2) badges.push('lightning-response');
        if (verification.complianceScore >= 95) badges.push('compliant');
        
        const trustProfile = {
            seller: seller,
            verificationStatus: verification.verificationStatus,
            totalAuctions: verification.totalAuctions,
            successfulAuctions: verification.successfulAuctions,
            successRate: (verification.successfulAuctions / verification.totalAuctions * 100).toFixed(1) + '%',
            avgSellerRating: verification.avgSellerRating,
            responseTime: verification.responseTime + ' hours',
            badges: badges,
            complianceScore: verification.complianceScore,
            totalRevenue: '$' + verification.totalRevenue.toLocaleString(),
            verifiedAt: verification.verifiedAt
        };
        
        res.json(trustProfile);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Update seller metrics (called after successful auction)
exports.updateSellerMetrics = async (req, res) => {
    try {
        const { sellerId, auctionAmount, isSuccessful } = req.body;
        
        const verification = await SellerVerification.findOne({ userId: sellerId });
        if (!verification) {
            return res.status(404).json({ message: 'Seller not verified' });
        }
        
        verification.totalAuctions += 1;
        if (isSuccessful) verification.successfulAuctions += 1;
        verification.totalRevenue += auctionAmount;
        
        // Recalculate compliance score
        const successRate = (verification.successfulAuctions / verification.totalAuctions);
        verification.complianceScore = Math.round(successRate * 100);
        
        await verification.save();
        
        res.json({
            message: 'Metrics updated',
            metrics: {
                totalAuctions: verification.totalAuctions,
                successfulAuctions: verification.successfulAuctions,
                successRate: (successRate * 100).toFixed(1) + '%',
                complianceScore: verification.complianceScore
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get buyer protection status
exports.getBuyerProtectionStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        
        const protection = {
            orderId,
            status: 'active',
            features: [
                {
                    name: 'Escrow Protection',
                    description: 'Payment held securely until delivery confirmed',
                    icon: '🔒'
                },
                {
                    name: 'Dispute Resolution',
                    description: 'Free dispute mediation service',
                    icon: '⚖️'
                },
                {
                    name: 'Return Guarantee',
                    description: 'Full refund if item not as described',
                    icon: '↩️'
                },
                {
                    name: 'Verified Seller',
                    description: 'Trading with verified & trusted seller',
                    icon: '✓'
                }
            ],
            coverage: {
                max: 100000,
                currency: 'INR'
            }
        };
        
        res.json(protection);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = exports;
