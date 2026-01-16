const BidConfidenceScore = require('../models/BidConfidenceScore');
const DeviceFingerprint = require('../models/DeviceFingerprint');
const AuctionAuditLog = require('../models/AuctionAuditLog');
const Bid = require('../models/Bid');
const User = require('../models/User');

// ===== BID CONFIDENCE SCORE CONTROLLER =====

exports.getBidConfidenceScore = async (req, res) => {
    try {
        const { userId } = req.params;
        
        let score = await BidConfidenceScore.findOne({ userId });
        
        if (!score) {
            // Create new score for user
            score = await BidConfidenceScore.create({
                userId,
                accountAge: 0,
                confidenceScore: 50,
                riskLevel: 'MEDIUM'
            });
        }
        
        res.json({
            success: true,
            score: score.confidenceScore,
            riskLevel: score.riskLevel,
            metrics: {
                accountAge: score.accountAge,
                successRate: score.successRate,
                paymentSuccessRate: score.paymentSuccessRate,
                disputeRate: score.disputeRate,
                fraudFlags: score.fraudFlags
            },
            restrictions: score.bidRestrictions,
            isShadowBidder: score.bidRestrictions.isShadowBidder
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateBidConfidenceAfterWin = async (req, res) => {
    try {
        const { userId } = req.body;
        
        let score = await BidConfidenceScore.findOne({ userId });
        if (!score) {
            score = await BidConfidenceScore.create({ userId });
        }
        
        score.recordWonAuction();
        await score.save();
        
        res.json({
            success: true,
            newScore: score.confidenceScore,
            riskLevel: score.riskLevel
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.recordFailedPayment = async (req, res) => {
    try {
        const { userId } = req.body;
        
        let score = await BidConfidenceScore.findOne({ userId });
        if (!score) {
            score = await BidConfidenceScore.create({ userId });
        }
        
        score.recordFailedPayment();
        await score.save();
        
        res.json({
            success: true,
            newScore: score.confidenceScore,
            riskLevel: score.riskLevel,
            restrictions: score.bidRestrictions
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.recordDispute = async (req, res) => {
    try {
        const { userId } = req.body;
        
        let score = await BidConfidenceScore.findOne({ userId });
        if (!score) {
            score = await BidConfidenceScore.create({ userId });
        }
        
        score.recordDispute();
        await score.save();
        
        res.json({
            success: true,
            newScore: score.confidenceScore,
            riskLevel: score.riskLevel
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== DEVICE FINGERPRINTING =====

exports.registerDeviceFingerprint = async (req, res) => {
    try {
        const { fingerprint, userAgent, ipAddress, browserFingerprint, timezone, language, platform, userId, email } = req.body;
        
        let device = await DeviceFingerprint.findOne({ fingerprint });
        
        if (device) {
            // Check if new account with same device
            const accountExists = device.associatedAccounts.some(a => a.userId.toString() === userId);
            
            if (!accountExists) {
                device.associatedAccounts.push({ userId, email });
                device.accountsCount = device.associatedAccounts.length;
                
                // Multiple accounts detected
                if (device.accountsCount > 1) {
                    device.multipleAccountsDetected = true;
                    device.isSuspicious = true;
                    
                    // Mark all associated accounts as suspicious
                    for (let account of device.associatedAccounts) {
                        let score = await BidConfidenceScore.findOne({ userId: account.userId });
                        if (score) {
                            score.suspiciousActivity = true;
                            score.fraudFlags += 5;
                            score.calculateConfidenceScore();
                            await score.save();
                        }
                    }
                }
            }
        } else {
            device = await DeviceFingerprint.create({
                fingerprint,
                userAgent,
                ipAddress,
                browserFingerprint,
                timezone,
                language,
                platform,
                associatedAccounts: [{ userId, email }],
                accountsCount: 1
            });
        }
        
        device.lastSeen = new Date();
        await device.save();
        
        res.json({
            success: true,
            isSuspicious: device.isSuspicious,
            multipleAccounts: device.multipleAccountsDetected,
            accountCount: device.accountsCount
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.checkDeviceSuspicion = async (req, res) => {
    try {
        const { fingerprint } = req.params;
        
        const device = await DeviceFingerprint.findOne({ fingerprint });
        
        if (!device) {
            return res.json({ success: true, isSuspicious: false });
        }
        
        res.json({
            success: true,
            isSuspicious: device.isSuspicious,
            multipleAccounts: device.multipleAccountsDetected,
            accountCount: device.accountsCount,
            silentlyRestricted: device.silentlyRestricted
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== AUCTION AUDIT LOG =====

exports.createAuditLog = async (req, res) => {
    try {
        const { auctionId, productName, productCategory, sellerEmail } = req.body;
        
        let log = await AuctionAuditLog.findOne({ auctionId });
        
        if (!log) {
            log = await AuctionAuditLog.create({
                auctionId,
                productName,
                productCategory,
                sellerEmail,
                events: [{
                    eventType: 'CREATED',
                    description: 'Auction created'
                }]
            });
        }
        
        res.json({ success: true, auditLogId: log._id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.logBidEvent = async (req, res) => {
    try {
        const { auctionId, bidderEmail, bidderId, bidAmount, previousAmount, ipAddress, deviceFingerprint, userAgent, bidConfidenceScore, isShadowBid } = req.body;
        
        let log = await AuctionAuditLog.findOne({ auctionId });
        
        if (!log) {
            return res.status(404).json({ success: false, error: 'Audit log not found' });
        }
        
        log.logEvent({
            eventType: 'BID_PLACED',
            bidderEmail,
            bidderId,
            bidAmount,
            previousBidAmount: previousAmount,
            ipAddress,
            deviceFingerprint,
            userAgent,
            bidConfidenceScore,
            isShadowBid
        });
        
        log.totalBids += 1;
        if (isShadowBid) {
            log.shadowBidCount += 1;
        }
        
        await log.save();
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAuditLog = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const log = await AuctionAuditLog.findOne({ auctionId });
        
        if (!log) {
            return res.status(404).json({ success: false, error: 'Audit log not found' });
        }
        
        res.json({
            success: true,
            auditLog: log
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.exportAuditLogPDF = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const log = await AuctionAuditLog.findOne({ auctionId });
        
        if (!log) {
            return res.status(404).json({ success: false, error: 'Audit log not found' });
        }
        
        const pdfData = log.generatePDFData();
        
        res.json({
            success: true,
            pdfData: pdfData,
            message: 'Use this data to generate PDF in admin panel'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.flagAuditLogForReview = async (req, res) => {
    try {
        const { auctionId, notes } = req.body;
        
        const log = await AuctionAuditLog.findOne({ auctionId });
        
        if (!log) {
            return res.status(404).json({ success: false, error: 'Audit log not found' });
        }
        
        log.flaggedForReview = true;
        log.reviewNotes = notes;
        await log.save();
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== SHADOW BIDDING =====

exports.processShadowBid = async (req, res) => {
    try {
        const { auctionId, bidAmount, userId } = req.body;
        
        // Get bid confidence score
        const score = await BidConfidenceScore.findOne({ userId });
        
        if (!score) {
            return res.status(404).json({ success: false, error: 'User score not found' });
        }
        
        // Check if user is shadow bidder
        if (score.bidRestrictions.isShadowBidder) {
            // Accept bid but don't let it affect auction
            return res.json({
                success: true,
                isShadowBid: true,
                message: 'Bid accepted but will not be counted in auction. Account flagged for suspicious activity.',
                bidProcessed: false
            });
        }
        
        return res.json({
            success: true,
            isShadowBid: false,
            bidProcessed: true
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getTrustBadges = async (req, res) => {
    try {
        const { userId } = req.params;
        
        const user = await User.findById(userId);
        const score = await BidConfidenceScore.findOne({ userId });
        
        const badges = [];
        
        if (score) {
            if (score.riskLevel === 'LOW') {
                badges.push({ name: 'Trusted Bidder', icon: '✓', color: '#00ff88' });
            }
            
            if (score.successRate >= 90) {
                badges.push({ name: 'High Success Rate', icon: '⭐', color: '#ffff00' });
            }
            
            if (score.disputeRate === 0 && score.totalDisputes > 5) {
                badges.push({ name: 'Zero Disputes', icon: '🛡️', color: '#00ff88' });
            }
            
            if (score.paymentSuccessRate === 100 && score.totalTransactions > 5) {
                badges.push({ name: 'Reliable Payer', icon: '💳', color: '#7000ff' });
            }
        }
        
        res.json({ success: true, badges });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
