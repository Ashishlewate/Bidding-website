const Auction = require('../models/Auction');

const startAuctionTimer = (auctionId, durationInSeconds) => {
    let timeLeft = durationInSeconds;

    const timer = setInterval(async () => {
        timeLeft--;

        if (timeLeft <= 0) {
            clearInterval(timer);
            // LOCK AUCTION logic [cite: 58]
            await Auction.findByIdAndUpdate(auctionId, { status: 'LOCKED' });
            console.log(`Auction ${auctionId} is now LOCKED.`);
            // Trigger Checkout Flow for highest bidder [cite: 62]
        }
    }, 1000);
};

module.exports = { startAuctionTimer };