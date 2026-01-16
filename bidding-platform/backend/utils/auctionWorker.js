const Auction = require('../models/Auction');
const Order = require('../models/Order');

const closeAuction = async (auctionId) => {
    try {
        // 1. LOCK AUCTION [cite: 58]
        const auction = await Auction.findById(auctionId).populate('currentHighestBid.bidder');
        
        if (!auction || auction.status !== 'ACTIVE') return;

        auction.status = 'LOCKED';
        await auction.save();

        // 2. Last second = Highest bidder wins [cite: 59]
        if (auction.currentHighestBid.bidder) {
            const winner = auction.currentHighestBid.bidder;
            
            // 3. Trigger Swiggy-Style Checkout Flow [cite: 62]
            // Calculate Final Amount: Bid + Fee + GST + Delivery [cite: 63, 64, 65, 66, 67]
            const winningAmount = auction.currentHighestBid.amount;
            const platformFee = Math.round(winningAmount * 0.05);
            const gst = Math.round((winningAmount + platformFee) * 0.18);
            const delivery = 50;
            const total = winningAmount + platformFee + gst + delivery;

            // Create the Pending Order [cite: 73]
            const order = await Order.create({
                buyer: winner._id,
                product: auction.product,
                winningBidAmount: winningAmount,
                platformFee,
                gst,
                deliveryCharge: delivery,
                totalAmount: total,
                status: 'PENDING'
            });

            console.log(`Auction ${auctionId} won by ${winner.name}. Order created.`);
            return order;
        } else {
            // No bids placed
            auction.status = 'COMPLETED';
            await auction.save();
        }
    } catch (err) {
        console.error("Error closing auction:", err);
    }
};

module.exports = { closeAuction };