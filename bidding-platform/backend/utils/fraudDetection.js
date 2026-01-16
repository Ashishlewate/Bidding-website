const User = require('../models/User');

const detectFakeBid = async (userId, auctionId) => {
    // Logic: If user wins but fails to checkout/pay within 30 mins
    const user = await User.findById(userId);
    
    if (!user) return { action: 'ERROR', msg: 'User not found' };

    // Increment strikes for non-payment
    user.strikeCount = (user.strikeCount || 0) + 1;

    if (user.strikeCount >= 3) {
        user.isBanned = true; // Ban account
        await user.save();
        return { 
            action: 'BANNED', 
            msg: "Fake Bid Detected - Account Locked. Entry Fee required to unban." 
        };
    }
    
    await user.save();
    return { action: 'WARNING', msg: "Unpaid win recorded. 3 strikes lead to a ban." };
};

module.exports = { detectFakeBid };