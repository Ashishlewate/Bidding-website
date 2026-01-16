const { EscrowWallet, SellerStrike, BuyerCommitmentFee, AuctionIntelligence } = require('../models/ExtendedFeatures');
const { Notification, TransactionReceipt, DemoMode } = require('../models/NotificationFeatures');

// ===== ESCROW WALLET =====

exports.holdPaymentInEscrow = async (req, res) => {
    try {
        const { userId, auctionId, amount } = req.body;
        
        const escrow = await EscrowWallet.create({
            userId,
            auctionId,
            amount,
            status: 'HELD',
            autoReleaseDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        });
        
        res.json({
            success: true,
            escrow,
            message: `₹${amount} held in escrow. Will auto-release in 7 days after delivery confirmation.`
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.confirmDelivery = async (req, res) => {
    try {
        const { auctionId, proofUrl } = req.body;
        
        const escrow = await EscrowWallet.findOne({ auctionId, status: 'HELD' });
        if (!escrow) return res.status(404).json({ success: false, error: 'Escrow not found' });
        
        escrow.deliveryConfirmed = true;
        escrow.deliveryConfirmedAt = new Date();
        escrow.deliveryProofUrl = proofUrl;
        escrow.autoReleaseDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        
        await escrow.save();
        
        res.json({ success: true, message: 'Delivery confirmed. Payment will auto-release in 7 days.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.releasePaymentToSeller = async (req, res) => {
    try {
        const { auctionId } = req.body;
        
        const escrow = await EscrowWallet.findOne({ auctionId, status: 'HELD' });
        if (!escrow) return res.status(404).json({ success: false, error: 'Escrow not found' });
        
        escrow.status = 'RELEASED_TO_SELLER';
        escrow.releasedAt = new Date();
        await escrow.save();
        
        res.json({ success: true, message: `₹${escrow.amount} released to seller` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.refundToBuyer = async (req, res) => {
    try {
        const { auctionId, reason } = req.body;
        
        const escrow = await EscrowWallet.findOne({ auctionId });
        escrow.status = 'REFUNDED_TO_BUYER';
        escrow.refundedAt = new Date();
        escrow.adminNotes = reason;
        
        await escrow.save();
        
        res.json({ success: true, message: `₹${escrow.amount} refunded to buyer` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== SELLER STRIKE SYSTEM =====

exports.issueStrike = async (req, res) => {
    try {
        const { sellerId, reason, auctionId, description, severity } = req.body;
        
        let strike = await SellerStrike.findOne({ sellerId });
        if (!strike) {
            strike = await SellerStrike.create({ sellerId });
        }
        
        strike.addStrike(reason, auctionId, description, severity);
        await strike.save();
        
        res.json({
            success: true,
            totalStrikes: strike.totalStrikes,
            isBanned: strike.isBanned,
            message: strike.isBanned ? 'Seller auto-banned (3 strikes)' : `Strike ${strike.totalStrikes}/3 issued`
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getSellerStrikes = async (req, res) => {
    try {
        const { sellerId } = req.params;
        const strike = await SellerStrike.findOne({ sellerId });
        
        res.json({
            success: true,
            strikes: strike || { totalStrikes: 0, isBanned: false }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== BUYER COMMITMENT FEE =====

exports.chargeBuyerCommitmentFee = async (req, res) => {
    try {
        const { buyerId, auctionId } = req.body;
        
        const fee = await BuyerCommitmentFee.create({
            buyerId,
            auctionId,
            feeAmount: 99,
            status: 'PAID'
        });
        
        res.json({
            success: true,
            fee,
            message: '₹99 commitment fee charged. Refundable if you win or genuine bid.'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.refundCommitmentFee = async (req, res) => {
    try {
        const { auctionId, buyerId } = req.body;
        
        const fee = await BuyerCommitmentFee.findOne({ auctionId, buyerId });
        fee.status = 'REFUNDED';
        fee.refundedAt = new Date();
        fee.autoRefunded = true;
        
        await fee.save();
        
        res.json({ success: true, message: '₹99 commitment fee refunded' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== AUCTION INTELLIGENCE =====

exports.getSmartBidSuggestion = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        let intel = await AuctionIntelligence.findOne({ auctionId });
        if (!intel) {
            intel = await AuctionIntelligence.create({ auctionId });
        }
        
        // Calculate next competitive bid
        const currentBid = 65000; // Get from auction model
        intel.suggestedNextBid = currentBid + intel.bidIncrement;
        
        res.json({
            success: true,
            suggestedBid: intel.suggestedNextBid,
            message: `Next competitive bid: ₹${intel.suggestedNextBid.toLocaleString('en-IN')}`
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getBidHeat = async (req, res) => {
    try {
        const { auctionId } = req.params;
        
        const intel = await AuctionIntelligence.findOne({ auctionId });
        if (!intel) return res.json({ success: true, bidHeat: 'LOW', bidHeatScore: 0 });
        
        const heat = intel.calculateBidHeat();
        await intel.save();
        
        res.json({
            success: true,
            bidHeat: heat,
            bidHeatScore: intel.bidHeatScore,
            totalBidders: intel.totalBidders,
            currentViewers: intel.currentViewers
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.updateLiveViewers = async (req, res) => {
    try {
        const { auctionId, viewerCount } = req.body;
        
        let intel = await AuctionIntelligence.findOne({ auctionId });
        if (!intel) {
            intel = await AuctionIntelligence.create({ auctionId });
        }
        
        intel.currentViewers = viewerCount;
        intel.viewerHistory.push({ timestamp: new Date(), count: viewerCount });
        await intel.save();
        
        res.json({ success: true, viewers: viewerCount });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== NOTIFICATIONS =====

exports.sendNotification = async (req, res) => {
    try {
        const { userId, type, title, message, auctionId, priority } = req.body;
        
        const notification = await Notification.create({
            userId,
            type,
            title,
            message,
            auctionId,
            priority: priority || 'MEDIUM'
        });
        
        res.json({ success: true, notification });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getUserNotifications = async (req, res) => {
    try {
        const { userId } = req.params;
        
        const notifications = await Notification.find({ userId })
            .sort({ createdAt: -1 })
            .limit(50);
        
        const unreadCount = notifications.filter(n => !n.isRead).length;
        
        res.json({
            success: true,
            notifications,
            unreadCount
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== TRANSACTION RECEIPT =====

exports.generateReceipt = async (req, res) => {
    try {
        const { auctionId, buyerId, sellerId, itemPrice, deliveryCharges } = req.body;
        
        const receipt = await TransactionReceipt.create({
            auctionId,
            buyerId,
            sellerId,
            itemPrice,
            deliveryCharges: deliveryCharges || 0,
            platformFee: (itemPrice * 2) / 100,
            gstPercentage: 18
        });
        
        res.json({
            success: true,
            receipt: {
                receiptNumber: receipt.receiptNumber,
                itemPrice: receipt.itemPrice,
                platformFee: receipt.platformFee,
                deliveryCharges: receipt.deliveryCharges,
                gst: receipt.gst,
                totalAmount: receipt.totalAmount,
                sellerReceives: receipt.sellerReceives,
                platformEarns: receipt.platformEarns
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// ===== DEMO MODE =====

exports.toggleDemoMode = async (req, res) => {
    try {
        const { isActive } = req.body;
        
        let demo = await DemoMode.findOne();
        if (!demo) {
            demo = await DemoMode.create({ isActive });
        } else {
            demo.isActive = isActive;
            await demo.save();
        }
        
        res.json({
            success: true,
            demoMode: demo.isActive,
            message: demo.isActive ? 'Demo mode activated' : 'Demo mode deactivated'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getDemoStats = async (req, res) => {
    try {
        const demo = await DemoMode.findOne();
        
        res.json({
            success: true,
            stats: demo ? demo.simulatedStats : {
                totalBids: 2847,
                auctionsCompleted: 542,
                fraudPrevented: 87,
                revenueSimulated: 842000
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

module.exports = exports;
