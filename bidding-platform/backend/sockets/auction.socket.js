module.exports = (io) => {
    const auctionNamespace = io.of('/auction');

    auctionNamespace.on('connection', (socket) => {
        // Socket Chat Room (Product ID) [cite: 44]
        socket.on('join_auction', (productId) => {
            socket.join(productId);
        });

        // Auction Flow: Users Place Bids [cite: 54]
        socket.on('place_bid', async ({ productId, userId, amount }) => {
            // Validation: Highest Bid Updates Live [cite: 56]
            // In a real app, check DB for current highest bid first
            auctionNamespace.to(productId).emit('bid_update', {
                highestBid: amount,
                bidderId: userId
            });
        });

        // Timer = 60 sec [cite: 52]
        socket.on('start_timer', (productId) => {
            let timeLeft = 60; 
            const timer = setInterval(() => {
                timeLeft--;
                auctionNamespace.to(productId).emit('timer_tick', { timeLeft });

                if (timeLeft <= 0) {
                    clearInterval(timer);
                    // LOCK AUCTION [cite: 58]
                    // Last second = Highest bidder wins [cite: 59]
                    auctionNamespace.to(productId).emit('auction_locked', { 
                        status: 'LOCKED',
                        msg: 'Highest Bidder Wins' 
                    });
                }
            }, 1000);
        });
    });
};