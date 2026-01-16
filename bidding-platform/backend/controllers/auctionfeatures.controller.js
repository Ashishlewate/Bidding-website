const { AuctionAntiSniping, SellerPriceBand, BidHistoryReplay } = require('../models/AuctionFeatures');
const Auction = require('../models/Auction');

// ===== ANTI-SNIPING RULE =====

exports.setupAntiSniping = async (req, res) => {
    try {
        const { auctionId, extensionTimeSeconds, sniperThresholdSeconds } = req.body;
        
        let antiSniping = await AuctionAntiSniping.findOne({ auctionId });
        
        if (!antiSniping) {
            antiSniping = await AuctionAntiSniping.create({
                auctionId,
                extensionTimeSeconds: extensionTimeSeconds || 15,
                sniperThresholdSeconds: sniperThresholdSeconds || 30,
                isEnabled: true
            });
        }
        
        const auction = await Auction.findById(auctionId);
        antiSniping.originalEndTime = auction.endTime;
        antiSniping.finalEndTime = auction.endTime;
        
        await antiSniping.save();
        
        res.json({
            success: true,
            antiSniping: {
                extensionTime: antiSniping.extensionTimeSeconds,
                sniperThreshold: antiSniping.sniperThresholdSeconds,
                enabled: antiSniping.isEnabled
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.checkAndExtendAuction = async (req, res) => {
    try {
        const { auctionId, bidderId } = req.body;
        
        const antiSniping = await AuctionAntiSniping.findOne({ auctionId });
        const auction = await Auction.findById(auctionId);
        
        if (!antiSniping || !antiSniping.isEnabled) {
            return res.json({ success: true, extended: false });
        }
        
        const timeToEnd = (auction.endTime - new Date()) / 1000; // seconds
        
        // Check if bid is within sniper threshold
        if (timeToEnd < antiSniping.sniperThresholdSeconds) {
            // Check if max extensions reached
            if (antiSniping.totalExtensions >= antiSniping.maxExtensionsAllowed) {
                return res.json({
                    success: true,
                    extended: false,
                    message: 'Max extensions reached'
                });
            }
            
            // Extend auction
            const newEndTime = new Date(auction.endTime.getTime() + antiSniping.extensionTimeSeconds * 1000);
            
            antiSniping.extensionHistory.push({
                triggeredBy: bidderId,
                triggerTime: new Date(),
                newEndTime,
                previousEndTime: auction.endTime
            });
            
            antiSniping.totalExtensions += 1;
            antiSniping.totalExtensionTime += antiSniping.extensionTimeSeconds;
            antiSniping.finalEndTime = newEndTime;
            
            // Update auction end time
            auction.endTime = newEndTime;
            
            await antiSniping.save();
            await auction.save();
            
            return res.json({
                success: true,
                extended: true,
                newEndTime,
                extensionSeconds: antiSniping.extensionTimeSeconds,
                totalExtensions: antiSniping.totalExtensions,
                message: `Auction extended by ${antiSniping.extensionTimeSeconds} seconds!`
            });
        }
        
        res.json({ success: true, extended: false });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getAntiSnipingInfo = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const antiSniping = await AuctionAntiSniping.findOne({ auctionId });
        
        if (!antiSniping) {
            return res.json({ success: true, enabled: false });
        }
        
        res.json({
            success: true,
            enabled: antiSniping.isEnabled,
            totalExtensions: antiSniping.totalExtensions,
            extensionTime: antiSniping.extensionTimeSeconds,
            sniperThreshold: antiSniping.sniperThresholdSeconds,
            extensionHistory: antiSniping.extensionHistory,
            totalExtensionTime: antiSniping.totalExtensionTime
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== SELLER PRICE BAND =====

exports.setPriceBand = async (req, res) => {
    try {
        const { auctionId, sellerId, minimumAcceptablePrice, expectedHighPrice, visibleMinimum, visibleMaximum } = req.body;
        
        let priceBand = await SellerPriceBand.findOne({ auctionId });
        
        if (!priceBand) {
            priceBand = await SellerPriceBand.create({
                auctionId,
                sellerId,
                minimumAcceptablePrice,
                expectedHighPrice,
                visibleMinimum: visibleMinimum || false,
                visibleMaximum: visibleMaximum || false
            });
        } else {
            priceBand.minimumAcceptablePrice = minimumAcceptablePrice;
            priceBand.expectedHighPrice = expectedHighPrice;
            priceBand.visibleMinimum = visibleMinimum;
            priceBand.visibleMaximum = visibleMaximum;
            await priceBand.save();
        }
        
        res.json({
            success: true,
            message: 'Price band set successfully',
            priceBand: {
                min: priceBand.minimumAcceptablePrice,
                max: priceBand.expectedHighPrice
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getPriceBandForBuyer = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const priceBand = await SellerPriceBand.findOne({ auctionId });
        
        if (!priceBand) {
            return res.json({
                success: true,
                hasRange: false
            });
        }
        
        const response = {
            success: true,
            hasRange: true
        };
        
        if (priceBand.visibleMinimum) {
            response.minimumPrice = priceBand.minimumAcceptablePrice;
        }
        
        if (priceBand.visibleMaximum) {
            response.maximumPrice = priceBand.expectedHighPrice;
        }
        
        response.message = this._generatePriceMessage(priceBand);
        
        res.json(response);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports._generatePriceMessage = (priceBand) => {
    if (priceBand.visibleMinimum && priceBand.visibleMaximum) {
        return `Seller expects: ₹${priceBand.minimumAcceptablePrice} - ₹${priceBand.expectedHighPrice}`;
    } else if (priceBand.visibleMinimum) {
        return `Seller expects minimum: ₹${priceBand.minimumAcceptablePrice}`;
    } else if (priceBand.visibleMaximum) {
        return `Seller expects around: ₹${priceBand.expectedHighPrice}`;
    }
    return 'Seller has set a price range (hidden)';
};

// ===== BID HISTORY REPLAY =====

exports.createBidHistoryReplay = async (req, res) => {
    try {
        const { auctionId } = req.body;
        
        let replay = await BidHistoryReplay.findOne({ auctionId });
        
        if (!replay) {
            replay = await BidHistoryReplay.create({
                auctionId,
                bids: []
            });
        }
        
        res.json({ success: true, replayId: replay._id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.addBidToReplay = async (req, res) => {
    try {
        const { auctionId, bidderEmail, bidderId, amount, confidenceScore, ipAddress, order } = req.body;
        
        const replay = await BidHistoryReplay.findOne({ auctionId });
        
        if (!replay) {
            return res.status(404).json({ success: false, error: 'Replay not found' });
        }
        
        const auction = await Auction.findById(auctionId);
        const relativeTimeToEnd = this._calculateTimeToEnd(auction.endTime);
        
        replay.bids.push({
            order,
            timestamp: new Date(),
            bidderEmail,
            bidderId,
            amount,
            confidenceScore,
            ipAddress,
            relativeTimeToEnd
        });
        
        // Update key moments
        if (replay.bids.length === 1) {
            replay.firstBid = { time: new Date(), bidder: bidderEmail, amount };
        }
        
        replay.lastBid = { time: new Date(), bidder: bidderEmail, amount };
        
        // Check if it's a war moment (multiple bids in last 30 sec)
        const thirtySecAgo = new Date(Date.now() - 30 * 1000);
        const recentBids = replay.bids.filter(b => b.timestamp >= thirtySecAgo);
        
        if (recentBids.length >= 3) {
            replay.warMoment = {
                startTime: recentBids[0].timestamp,
                endTime: new Date(),
                bidCount: recentBids.length,
                topBidders: [...new Set(recentBids.map(b => b.bidderEmail))]
            };
        }
        
        await replay.save();
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getBidHistoryReplay = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const replay = await BidHistoryReplay.findOne({ auctionId });
        
        if (!replay) {
            return res.status(404).json({ success: false, error: 'Replay not found' });
        }
        
        res.json({
            success: true,
            replay: {
                bids: replay.bids,
                firstBid: replay.firstBid,
                lastBid: replay.lastBid,
                largestJump: replay.largestJump,
                warMoment: replay.warMoment,
                totalBids: replay.totalBids
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports._calculateTimeToEnd = (endTime) => {
    const seconds = Math.max(0, (endTime - new Date()) / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}m ${secs}s remaining`;
};
