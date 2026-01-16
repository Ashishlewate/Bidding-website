const User = require('../models/User');

const checkFraudStatus = async (req, res, next) => {
    const userId = req.user.id; // From Auth Middleware
    const user = await User.findById(userId);

    if (user.isBanned) {
        return res.status(403).json({ msg: "Access Denied: Account Banned for Fraudulent Bidding" });
    }
    
    // Logic for Fake Bid Detected? 
    // Example: If user bids but never pays, increase strike count
    next();
};

module.exports = checkFraudStatus;
