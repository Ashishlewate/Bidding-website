const Bid = require('../models/Bid');
const Auction = require('../models/Auction');
const User = require('../models/User');
const AuctionRules = require('../models/AuctionRules');

// Fraud Detection System
class FraudDetectionEngine {
    // Check for suspicious bidding patterns (safe for guests)
    static async checkSuspiciousBidding(userId, auctionId, bidAmount) {
        const rules = await AuctionRules.findOne().catch(() => null) || {};
        const patterns = rules.suspiciousBiddingPatterns || {};
        const violations = [];
        const isGuest = !userId || userId === 'guest';

        // Rule 1: Rapid bidding (sniping prevention) — skip for guests
        if (!isGuest) {
            const recentBids = await Bid.find({
                bidder: userId,
                auction: auctionId,
                time: { $gte: new Date(Date.now() - 60000) }
            });
            if (patterns.maxBidsPerMinute && recentBids.length > patterns.maxBidsPerMinute) {
                violations.push({ type: 'rapid-bidding', severity: 'medium', message: 'Abnormal bidding frequency detected' });
            }
        }

        // Rule 2: Bid increment too small — relative to last bid amount
        const lastBid = await Bid.findOne({ auction: auctionId }).sort({ amount: -1 });
        if (lastBid && patterns.minBidIncrementPercentage) {
            const incrementPercentage = ((bidAmount - lastBid.amount) / Math.max(lastBid.amount, 1)) * 100;
            if (incrementPercentage < patterns.minBidIncrementPercentage) {
                violations.push({ type: 'insufficient-increment', severity: 'low', message: 'Bid increment below minimum threshold' });
            }
        }

        // Rule 3: User reputation & account age — skip for guests
        if (!isGuest) {
            const user = await User.findById(userId).catch(() => null);
            if (user) {
                const accountAgeDays = (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24);
                if (accountAgeDays < (rules.buyerRequirements?.minAccountAgeDays || 1) && bidAmount > 10000) {
                    violations.push({ type: 'new-account-high-bid', severity: 'high', message: 'New account placing unusually high bids' });
                }
            }
        }

        // Rule 4: Price deviation from reserve — only if reservePrice exists
        const auction = await Auction.findById(auctionId).catch(() => null);
        if (auction && auction.reservePrice && rules.bidValidation?.rejectIfPriceDeviation) {
            const deviation = ((bidAmount - auction.reservePrice) / Math.max(auction.reservePrice, 1)) * 100;
            if (deviation > rules.bidValidation.rejectIfPriceDeviation) {
                violations.push({ type: 'price-anomaly', severity: 'high', message: 'Bid significantly deviates from expected range' });
            }
        }

        // Rule 5: Self-bidding — only if user and seller exist
        if (!isGuest && auction && auction.seller && auction.seller.toString() === String(userId)) {
            violations.push({ type: 'self-bidding', severity: 'critical', message: 'Seller cannot bid on own auction' });
        }

        return {
            isSuspicious: violations.length > 0,
            violationCount: violations.length,
            violations,
            riskScore: this.calculateRiskScore(violations)
        };
    }
    
    // Check user behavior patterns
    static async checkUserBehavior(userId) {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        
        // Get user's bidding history
        const recentBids = await Bid.find({
            bidderId: userId,
            createdAt: { $gte: thirtyDaysAgo }
        });
        
        // Get user's wins/losses
        const user = await User.findById(userId);
        
        const flags = [];
        
        // Flag: Won too many auctions without paying
        const unpaidOrders = user.unpaidOrders || 0;
        if (unpaidOrders > 3) {
            flags.push({
                type: 'unpaid-orders',
                severity: 'high',
                message: `${unpaidOrders} unpaid orders detected`
            });
        }
        
        // Flag: Multiple chargebacks
        if (user.chargebackCount > 1) {
            flags.push({
                type: 'chargebacks',
                severity: 'critical',
                message: 'Multiple payment disputes detected'
            });
        }
        
        // Flag: Rapid account switching (IP analysis would be ideal)
        // For now, check similar email patterns
        const similarUsers = await User.find({
            email: new RegExp(user.email.split('@')[0].substring(0, 3))
        });
        
        if (similarUsers.length > 5) {
            flags.push({
                type: 'account-farming',
                severity: 'high',
                message: 'Suspicious account creation pattern'
            });
        }
        
        return {
            hasRedFlags: flags.length > 0,
            flags: flags,
            trustScore: 100 - (flags.length * 20)
        };
    }
    
    // Calculate composite risk score
    static calculateRiskScore(violations) {
        let score = 0;
        
        violations.forEach(v => {
            if (v.severity === 'low') score += 10;
            else if (v.severity === 'medium') score += 30;
            else if (v.severity === 'high') score += 50;
            else if (v.severity === 'critical') score += 100;
        });
        
        return Math.min(score, 100); // Cap at 100
    }
    
    // Determine action based on risk
    static getAutoAction(riskScore) {
        if (riskScore >= 80) return 'block-user';
        if (riskScore >= 40) return 'reject-bid';
        if (riskScore >= 20) return 'warn';
        return 'allow';
    }
}

module.exports = FraudDetectionEngine;
