const User = require('../models/User');
const Order = require('../models/Order');

exports.completeLifecycle = async (req, res) => {
    try {
        const { orderId, sellerId, rating } = req.body;

        // 1. Verify order is 'delivered' (Lowercase to match Model)
        const order = await Order.findById(orderId);
        
        // Safety Check: Ensure order exists
        if (!order) {
             return res.status(404).json({ msg: "Order not found" });
        }

        if (order.status !== 'delivered') {
            return res.status(400).json({ msg: "Cannot rate before delivery" });
        }

        // 2. Buyer Rates Seller & Seller Reputation Updates
        const seller = await User.findById(sellerId);
        if (seller) {
            const newTotalRatings = (seller.totalRatings || 0) + 1;
            const currentScore = seller.reputationScore || 0;
            
            // Calculate new weighted average
            const newScore = ((currentScore * (seller.totalRatings || 0)) + rating) / newTotalRatings;

            seller.reputationScore = parseFloat(newScore.toFixed(1));
            seller.totalRatings = newTotalRatings;
            
            // Also update the simple 'rating' field for compatibility
            seller.rating = seller.reputationScore; 
            
            await seller.save();
        }

        // 3. Final Step: "Archive" the Order
        // Since 'ARCHIVED' isn't in your enum, we use a flag or keep it as 'delivered'
        // Ideally, update your Order model enum to include 'completed' or 'archived'.
        // For now, we will mark it as 'delivered' (or add a boolean isArchived: true if you update the model)
        // If you REALLY want 'ARCHIVED', go to models/Order.js and add 'archived' to the enum list.
        
        // Assuming you updated Order.js enum, or we just leave it as delivered:
        // await Order.findByIdAndUpdate(orderId, { status: 'archived' }); 
        
        res.json({ 
            success: true, 
            msg: "Transaction Complete. Seller Reputation Updated." 
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: err.message });
    }
};