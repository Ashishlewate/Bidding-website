const User = require('../models/User');

// Middleware to prevent banned users from bidding
const restrictBannedUsers = async (req, res, next) => {
    try {
        // req.user.id comes from your 'protect' middleware
        const user = await User.findById(req.user.id);
        
        if (!user) {
            return res.status(404).json({ success: false, msg: "User not found" });
        }

        // TRUST + ANTI-FRAUD logic [cite: 87, 88]
        if (user.isBanned) {
            return res.status(403).json({ 
                success: false, 
                msg: "Your account is banned for fake bidding. Please contact support." 
            });
        }
        
        next();
    } catch (err) {
        res.status(500).json({ success: false, msg: "Security check failed" });
    }
};

module.exports = { restrictBannedUsers };