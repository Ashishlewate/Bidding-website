const { PlatformFee, FeaturedAuctionBoost } = require('../models/BusinessFeatures');
const Auction = require('../models/Auction');

// ===== PLATFORM FEE ENGINE =====

exports.calculateFees = async (req, res) => {
    try {
        const { auctionId, finalPrice, deliveryCharges } = req.body;
        
        let fee = await PlatformFee.findOne({ auctionId });
        
        if (!fee) {
            fee = await PlatformFee.create({
                auctionId,
                finalPrice,
                'buyerFees.deliveryCharges': deliveryCharges || 0
            });
        } else {
            fee.finalPrice = finalPrice;
            fee.buyerFees.deliveryCharges = deliveryCharges || 0;
        }
        
        const breakdown = fee.calculateFees();
        await fee.save();
        
        res.json({
            success: true,
            finalPrice,
            breakdown: {
                sellerGetsPaid: breakdown.sellerGets,
                buyerPayTotal: breakdown.buyerPays,
                platformEarns: breakdown.platformEarns
            },
            sellerBreakdown: {
                grossAmount: fee.sellerPayment.grossAmount,
                commissionPercent: fee.sellerFees.commissionPercentage + '%',
                commissionAmount: fee.sellerFees.commissionAmount,
                platformFee: fee.sellerFees.platformFeeAmount,
                netAmount: fee.sellerPayment.netAmount,
                breakdown: fee.sellerPayment.breakdown
            },
            buyerBreakdown: {
                itemCost: fee.buyerPayment.itemCost,
                deliveryCharges: fee.buyerPayment.deliveryCharges,
                gstPercent: fee.buyerFees.gstPercentage + '%',
                gstAmount: fee.buyerPayment.taxes,
                buyerProtectionFee: fee.buyerPayment.buyerProtectionFee,
                totalCost: fee.buyerPayment.totalCost
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getFeeBreakdown = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const fee = await PlatformFee.findOne({ auctionId });
        
        if (!fee) {
            return res.status(404).json({ success: false, error: 'Fee record not found' });
        }
        
        res.json({
            success: true,
            fees: {
                sellerPayment: fee.sellerPayment,
                buyerPayment: fee.buyerPayment,
                platformRevenue: fee.platformRevenue,
                status: fee.status
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.processFeePayment = async (req, res) => {
    try {
        const { auctionId, transactionId } = req.body;
        
        const fee = await PlatformFee.findOne({ auctionId });
        
        if (!fee) {
            return res.status(404).json({ success: false, error: 'Fee record not found' });
        }
        
        fee.status = 'PROCESSED';
        fee.transactionId = transactionId;
        fee.paidAt = new Date();
        
        await fee.save();
        
        res.json({
            success: true,
            message: 'Payment processed',
            sellerAmount: fee.sellerPayment.netAmount,
            platformAmount: fee.platformRevenue.totalRevenue
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== FEATURED AUCTION BOOST =====

exports.createBoost = async (req, res) => {
    try {
        const { auctionId, sellerId, tier, durationDays } = req.body;
        
        let boost = await FeaturedAuctionBoost.findOne({ auctionId });
        
        if (!boost) {
            boost = await FeaturedAuctionBoost.create({
                auctionId,
                sellerId
            });
        }
        
        boost.activateBoost(tier, durationDays);
        await boost.save();
        
        res.json({
            success: true,
            boost: {
                tier: boost.boostTier,
                cost: boost.boostCost,
                costPerDay: boost.boostCostPerDay,
                durationDays: boost.durationDays,
                startDate: boost.startDate,
                endDate: boost.endDate,
                features: boost.features
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getActiveBoosts = async (req, res) => {
    try {
        const boosts = await FeaturedAuctionBoost.find({
            isActive: true,
            endDate: { $gt: new Date() }
        }).populate('auctionId', 'name startingPrice');
        
        const tierCounts = {};
        boosts.forEach(boost => {
            tierCounts[boost.boostTier] = (tierCounts[boost.boostTier] || 0) + 1;
        });
        
        res.json({
            success: true,
            activeBoosts: boosts.length,
            byTier: tierCounts,
            boosts: boosts.map(b => ({
                auctionId: b.auctionId,
                tier: b.boostTier,
                costPerDay: b.boostCostPerDay,
                endsAt: b.endDate,
                daysRemaining: Math.ceil((b.endDate - new Date()) / (24 * 60 * 60 * 1000))
            }))
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getHomepageFeatured = async (req, res) => {
    try {
        const featured = await FeaturedAuctionBoost.find({
            isActive: true,
            'features.isOnHomePage': true,
            endDate: { $gt: new Date() }
        }).sort({ 'features.homePagePosition': 1 })
            .populate('auctionId', 'name startingPrice currentBid image endTime');
        
        res.json({
            success: true,
            featured: featured.map(f => ({
                auction: f.auctionId,
                tier: f.boostTier,
                highlighted: f.features.isHighlighted,
                highlightColor: f.features.highlightColor,
                isVIP: f.features.isVIP,
                vipBadge: f.features.vipBadge,
                impressions: f.impressions,
                clicks: f.clicks
            }))
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.trackBoostMetrics = async (req, res) => {
    try {
        const { auctionId, action } = req.body; // action: 'impression' or 'click'
        
        const boost = await FeaturedAuctionBoost.findOne({ auctionId });
        
        if (!boost) {
            return res.status(404).json({ success: false, error: 'Boost not found' });
        }
        
        if (action === 'impression') {
            boost.impressions += 1;
        } else if (action === 'click') {
            boost.clicks += 1;
        }
        
        boost.conversionRate = (boost.clicks / boost.impressions * 100).toFixed(2);
        
        await boost.save();
        
        res.json({
            success: true,
            impressions: boost.impressions,
            clicks: boost.clicks,
            conversionRate: boost.conversionRate + '%'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getBoostAnalytics = async (req, res) => {
    try {
        const boosts = await FeaturedAuctionBoost.find({ isActive: true });
        
        let totalRevenue = 0;
        let totalImpressions = 0;
        let totalClicks = 0;
        
        boosts.forEach(boost => {
            totalRevenue += boost.boostCost;
            totalImpressions += boost.impressions;
            totalClicks += boost.clicks;
        });
        
        const avgConversionRate = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : 0;
        
        res.json({
            success: true,
            analytics: {
                activeBoosts: boosts.length,
                totalRevenue,
                totalImpressions,
                totalClicks,
                avgConversionRate: avgConversionRate + '%',
                byTier: {
                    SILVER: boosts.filter(b => b.boostTier === 'SILVER').length,
                    GOLD: boosts.filter(b => b.boostTier === 'GOLD').length,
                    PLATINUM: boosts.filter(b => b.boostTier === 'PLATINUM').length
                }
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.cancelBoost = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const boost = await FeaturedAuctionBoost.findOne({ auctionId });
        
        if (!boost) {
            return res.status(404).json({ success: false, error: 'Boost not found' });
        }
        
        boost.isActive = false;
        boost.endDate = new Date();
        
        await boost.save();
        
        res.json({ success: true, message: 'Boost cancelled' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
