const Dispute = require('../models/DisputeResolution');
const Order = require('../models/Order');
const UserNotification = require('../models/UserNotification');

// Open a dispute
exports.openDispute = async (req, res) => {
    try {
        const { orderId, category, description, evidence } = req.body;
        const userId = req.user.id;
        
        const order = await Order.findById(orderId).populate('auctionId sellerId');
        if (!order) return res.status(404).json({ message: 'Order not found' });
        
        // Check if dispute already exists
        const existingDispute = await Dispute.findOne({
            orderId,
            status: { $in: ['open', 'under-review'] }
        });
        if (existingDispute) {
            return res.status(400).json({ message: 'Dispute already exists for this order' });
        }
        
        const dispute = new Dispute({
            orderId,
            auctionId: order.auctionId,
            buyerId: userId,
            sellerId: order.sellerId,
            category,
            description,
            buyerEvidence: evidence,
            status: 'open',
            responseDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours
        });
        
        await dispute.save();
        
        // Notify seller
        await UserNotification.create({
            userId: order.sellerId,
            type: 'dispute-opened',
            title: 'Dispute Opened',
            message: `A buyer has opened a dispute for order ${orderId}`,
            auctionId: order.auctionId,
            orderId,
            priority: 'high',
            actionUrl: `/disputes/${dispute._id}`
        });
        
        res.json({
            message: 'Dispute opened successfully',
            dispute,
            responseDeadline: dispute.responseDeadline
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Seller responds to dispute
exports.respondToDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        const { response, evidence } = req.body;
        const userId = req.user.id;
        
        const dispute = await Dispute.findById(disputeId);
        if (!dispute) return res.status(404).json({ message: 'Dispute not found' });
        
        if (dispute.sellerId.toString() !== userId.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }
        
        dispute.sellerEvidence = evidence;
        dispute.status = 'seller-responded';
        dispute.updatedAt = new Date();
        
        await dispute.save();
        
        // Notify buyer that seller responded
        await UserNotification.create({
            userId: dispute.buyerId,
            type: 'dispute-opened',
            title: 'Seller Responded',
            message: 'The seller has responded to your dispute',
            orderId: dispute.orderId,
            priority: 'high'
        });
        
        res.json({
            message: 'Response submitted',
            dispute
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Admin reviews and resolves dispute
exports.resolveDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        const { resolution, refundAmount, adminNotes } = req.body;
        const adminId = req.user.id;
        
        const dispute = await Dispute.findById(disputeId);
        if (!dispute) return res.status(404).json({ message: 'Dispute not found' });
        
        dispute.status = 'resolved';
        dispute.resolution = resolution;
        dispute.refundAmount = refundAmount || 0;
        dispute.adminNotes = adminNotes;
        dispute.reviewedBy = adminId;
        dispute.resolvedAt = new Date();
        
        await dispute.save();
        
        // Notify both parties
        await UserNotification.create({
            userId: dispute.buyerId,
            type: 'dispute-opened',
            title: 'Dispute Resolved',
            message: `Your dispute has been resolved. ${resolution === 'refund' ? 'Refund processing...' : 'See details'}`,
            orderId: dispute.orderId,
            priority: 'high'
        });
        
        await UserNotification.create({
            userId: dispute.sellerId,
            type: 'dispute-opened',
            title: 'Dispute Resolved',
            message: `Dispute resolved: ${adminNotes}`,
            orderId: dispute.orderId,
            priority: 'high'
        });
        
        res.json({
            message: 'Dispute resolved',
            dispute
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get dispute details
exports.getDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        
        const dispute = await Dispute.findById(disputeId)
            .populate('buyerId', 'username email')
            .populate('sellerId', 'username email')
            .populate('reviewedBy', 'username');
        
        if (!dispute) return res.status(404).json({ message: 'Dispute not found' });
        
        res.json(dispute);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// List user's disputes
exports.getUserDisputes = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const disputes = await Dispute.find({
            $or: [
                { buyerId: userId },
                { sellerId: userId }
            ]
        })
        .sort({ createdAt: -1 });
        
        res.json({
            disputes,
            total: disputes.length,
            openCount: disputes.filter(d => d.status === 'open').length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Appeal dispute decision
exports.appealDispute = async (req, res) => {
    try {
        const { disputeId } = req.params;
        const { appealReason } = req.body;
        const userId = req.user.id;
        
        const dispute = await Dispute.findById(disputeId);
        if (!dispute) return res.status(404).json({ message: 'Dispute not found' });
        
        if (!['refund', 'partial-refund', 'no-action'].includes(dispute.resolution)) {
            return res.status(400).json({ message: 'Cannot appeal this dispute status' });
        }
        
        dispute.appeal = {
            appealedBy: dispute.buyerId.toString() === userId.toString() ? 'buyer' : 'seller',
            reason: appealReason,
            appealedAt: new Date(),
            status: 'pending'
        };
        
        dispute.status = 'buyer-appealed';
        
        await dispute.save();
        
        res.json({
            message: 'Appeal submitted',
            dispute
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = exports;
