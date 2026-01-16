const Order = require('../models/Order');
const Auction = require('../models/Auction');

exports.createOrder = async (req, res) => {
    try {
        const { auctionId, shippingAddress } = req.body;
        const buyerId = req.user.id;

        // 1. Verify Auction is won by this user
        const auction = await Auction.findById(auctionId).populate('product');
        if (!auction) return res.status(404).json({ msg: 'Auction not found' });

        if (auction.status !== 'closed' && auction.status !== 'sold') {
             // In a real app, you might check if time ended and winner matches
            return res.status(400).json({ msg: 'Auction is not ready for order' });
        }

        // Check if user is the winner (assuming you set winner logic in auction controller)
        if (auction.winner.toString() !== buyerId) {
            return res.status(401).json({ msg: 'You are not the winner of this auction' });
        }

        // 2. Create Order
        const newOrder = new Order({
            buyer: buyerId,
            auction: auctionId,
            product: auction.product._id,
            amount: auction.currentBid,
            shippingAddress
        });

        await newOrder.save();

        res.status(201).json(newOrder);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ buyer: req.user.id })
            .populate('product', ['title', 'images'])
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Buyer confirms delivery (sets status to 'delivered')
exports.confirmDelivery = async (req, res) => {
    try {
        const orderId = req.params.id;
        const buyerId = req.user.id;

        const order = await Order.findById(orderId);
        if (!order) return res.status(404).json({ msg: 'Order not found' });

        if (order.buyer.toString() !== buyerId) {
            return res.status(401).json({ msg: 'Not authorized to confirm this order' });
        }

        // Optional: accept delivery meta info
        const { deliveryAddress, deliveryStatus, deliveryDate, packaging, sellerService, comments } = req.body || {};
        order.status = 'delivered';
        order.deliveryInfo = { deliveryAddress, deliveryStatus, deliveryDate, packaging, sellerService, comments };

        await order.save();
        res.json({ success: true, msg: 'Delivery confirmed', order });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};