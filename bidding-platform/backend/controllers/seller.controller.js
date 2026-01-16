const Order = require('../models/Order');

// Update status to "SHIPPED"
exports.updateToShipped = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        
        // Seller logic: Only the seller can pack item 
        order.status = 'shipped'; // Delivery Partner Assigned 
        await order.save();

        res.json({ success: true, status: 'Out for Delivery' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};