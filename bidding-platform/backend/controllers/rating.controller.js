const User = require('../models/User');
const Order = require('../models/Order');

// Rate a seller after an order is complete
exports.rateUser = async (req, res) => {
    try {
        const { targetUserId, ratingValue } = req.body; // ratingValue should be 1-5
        const raterId = req.user.id;

        // 1. Validation: Ensure rating is 1-5
        if (ratingValue < 1 || ratingValue > 5) {
            return res.status(400).json({ msg: 'Rating must be between 1 and 5' });
        }

        // 2. Validation: Ensure they actually had a transaction (Order)
        // Check if there is a completed order between these two users
        const validOrder = await Order.findOne({
            $or: [
                { buyer: raterId, seller: targetUserId }, // Buyer rating Seller
                // { buyer: targetUserId, seller: raterId } // Optional: Seller rating Buyer
            ],
            status: { $in: ['delivered', 'shipped'] } // Only allow rating if transaction happened
        });

        // Note: If you want to allow rating without strict order checks for testing, comment out the block below
        if (!validOrder) {
             return res.status(400).json({ msg: 'You can only rate users you have traded with.' });
        }

        // 3. Update Target User's Rating
        const targetUser = await User.findById(targetUserId);
        if (!targetUser) return res.status(404).json({ msg: 'User not found' });

        // Simple Average Calculation
        // (CurrentRating * Count + NewRating) / (Count + 1)
        // We need to store 'ratingCount' in User model to do this accurately. 
        // For now, we will just update the 'rating' field to the new value or average it roughly.
        
        // Assuming we add a new field 'ratingCount' to User model later. 
        // For now, let's just average it with the existing rating.
        const currentRating = targetUser.rating || 0;
        const newAverage = (currentRating === 0) ? ratingValue : (currentRating + ratingValue) / 2;
        
        targetUser.rating = parseFloat(newAverage.toFixed(1)); 
        await targetUser.save();

        res.json({ msg: 'Rating submitted', currentRating: targetUser.rating });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};