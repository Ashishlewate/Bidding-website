const Order = require('../models/Order');
const Auction = require('../models/Auction');

exports.processPayment = async (req, res) => {
    try {
        const { orderId, paymentMethod } = req.body;
        const buyerId = req.user.id;

        // 1. Find the Order
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ msg: 'Order not found' });
        }

        // 2. Verify Buyer
        if (order.buyer.toString() !== buyerId) {
            return res.status(401).json({ msg: 'Not authorized to pay for this order' });
        }

        if (order.status === 'paid' || order.status === 'shipped') {
            return res.status(400).json({ msg: 'Order is already paid' });
        }

        // 3. MOCK PAYMENT GATEWAY LOGIC
        // In a real app, you would charge the card here using Stripe/PayPal.
        // For now, we assume it always succeeds.
        const paymentSuccess = true; 

        if (paymentSuccess) {
            order.status = 'paid';
            order.paymentDetails = {
                method: paymentMethod || 'credit_card',
                transactionId: `TXN_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                paidAt: Date.now()
            };
            
            await order.save();

            // Optional: Update Auction status to 'sold' if not already
            await Auction.findByIdAndUpdate(order.auction, { status: 'sold' });

            return res.json({ 
                success: true, 
                msg: 'Payment successful', 
                order 
            });
        } else {
            return res.status(400).json({ msg: 'Payment failed' });
        }

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};