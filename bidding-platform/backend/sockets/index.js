const Bid = require('../models/Bid');

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);

        // Authenticate User for Notifications
        const userId = socket.handshake.query.userId;
        if (userId) {
            socket.join(`user_${userId}`);
            console.log(`User ${userId} connected for private notifications`);
        }

        // User joins a specific auction page (Room)
        socket.on('joinAuction', (auctionId) => {
            socket.join(auctionId);
            console.log(`User joined auction room: ${auctionId}`);
        });

        // User leaves the page
        socket.on('leaveAuction', (auctionId) => {
            socket.leave(auctionId);
        });

        // ✅ EVENT: Bid Placed (Triggered by client after successful API call)
        socket.on('bid-placed', async (data) => {
            const { auctionId, newBidAmount, bidderName } = data;
            
            // 1. Broadcast to everyone in the auction room (Update current price)
            io.to(auctionId).emit('price-update', {
                auctionId,
                newPrice: newBidAmount,
                bidderName: bidderName || 'Anonymous',
                timestamp: new Date()
            });

            // 2. Notify previous bidders (Outbid Alert)
            try {
                // Find distinct bidders for this auction to notify them
                const previousBids = await Bid.find({ auction: auctionId })
                    .distinct('bidder');
                
                previousBids.forEach(prevBidderId => {
                    // Don't notify the person who just bid
                    if (prevBidderId.toString() !== (userId || '')) {
                         io.to(`user_${prevBidderId}`).emit('outbid-alert', {
                            auctionId,
                            newBid: newBidAmount,
                            message: `New bid of ₹${newBidAmount} placed!`,
                            timestamp: new Date()
                        });
                    }
                });
            } catch (err) {
                console.error("Error sending outbid notifications:", err);
            }
        });

        // ✅ EVENT: Delivery Confirmed
        socket.on('delivery-confirmed', async (data) => {
            const { orderId, sellerId } = data;
            io.to(`user_${sellerId}`).emit('delivery-confirmed', {
                orderId,
                message: 'Delivery confirmed by buyer. Payment releasing...'
            });
        });

        socket.on('disconnect', () => {
             if (userId) {
                socket.leave(`user_${userId}`);
             }
            console.log('Client disconnected');
        });
    });
};