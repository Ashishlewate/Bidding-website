const User = require('../models/User');
const Auction = require('../models/Auction');
const Order = require('../models/Order');
const SellerVerification = require('../models/SellerVerification');
const UserNotification = require('../models/UserNotification');

// Get all users (for management)
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password'); // Don't show passwords
        res.json(users);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// Get System Stats (Dashboard Overview)
exports.getDashboardStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalAuctions = await Auction.countDocuments();
        const totalOrders = await Order.countDocuments();
        
        // Add verification queue count
        const pendingVerifications = await SellerVerification.countDocuments({ verificationStatus: 'pending' });

        res.json({
            users: totalUsers,
            auctions: totalAuctions,
            orders: totalOrders,
            pendingVerifications
        });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// Get Pending Verifications
exports.getPendingVerifications = async (req, res) => {
    try {
        const pending = await SellerVerification.find({ verificationStatus: 'pending' })
            .populate('userId', 'username email');
        
        res.json(pending);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// Get All Auctions
exports.getAllAuctions = async (req, res) => {
    try {
        const auctions = await Auction.find()
            .populate('seller', 'username email')
            .sort({ createdAt: -1 });
        res.json(auctions);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// Delete Auction
exports.deleteAuction = async (req, res) => {
    try {
        await Auction.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Auction removed' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// Review Seller Verification (Approve/Reject)
exports.reviewSellerVerification = async (req, res) => {
  try {
    const { verificationId, approved, rejectionReason } = req.body;
    
    // Find and update the verification record
    const verification = await SellerVerification.findByIdAndUpdate(
      verificationId,
      {
        verificationStatus: approved ? 'verified' : 'failed',
        verifiedAt: approved ? new Date() : null,
        complianceScore: approved ? 100 : 30,
        rejectionReason: approved ? '' : rejectionReason
      },
      { new: true }
    );
    
    if (!verification) {
        return res.status(404).json({ msg: 'Verification record not found' });
    }

    // Also update the User model specific fields if needed
    if (approved) {
        await User.findByIdAndUpdate(verification.userId, { 
            isVerified: true,
            sellerBadge: 'Blue Verified' 
        });
    }
    
    // Notify seller
    await UserNotification.create({
      userId: verification.userId,
      type: 'seller-verified',
      title: approved ? 'Verification Approved! ✓' : 'Verification Failed',
      message: approved 
        ? 'You are now a verified seller. Start creating auctions!'
        : `Reason: ${rejectionReason || 'Documents unclear'}. Please resubmit documents.`,
      priority: 'high'
    });
    
    res.json({ message: `Seller ${approved ? 'verified' : 'rejected'} successfully`, verification });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// Ban a user (Delete)
exports.deleteUser = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ msg: 'User removed' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};