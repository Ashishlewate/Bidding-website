const Watchlist = require('../models/Watchlist');
const Auction = require('../models/Auction');
const UserNotification = require('../models/UserNotification');

// Add to watchlist
exports.addToWatchlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { auctionId } = req.params;
        
        // Check if auction exists
        const auction = await Auction.findById(auctionId);
        if (!auction) return res.status(404).json({ message: 'Auction not found' });
        
        // Check if already in watchlist
        let watchlistItem = await Watchlist.findOne({ userId, auctionId });
        
        if (watchlistItem) {
            return res.status(400).json({ message: 'Already in watchlist' });
        }
        
        watchlistItem = new Watchlist({
            userId,
            auctionId,
            addedAt: new Date()
        });
        
        await watchlistItem.save();
        
        res.json({
            message: 'Added to watchlist',
            watchlistItem
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Remove from watchlist
exports.removeFromWatchlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { auctionId } = req.params;
        
        const result = await Watchlist.deleteOne({ userId, auctionId });
        
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Not in watchlist' });
        }
        
        res.json({ message: 'Removed from watchlist' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get user's watchlist
exports.getWatchlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const { status = 'watching' } = req.query;
        
        let query = { userId };
        if (status) query.status = status;
        
        const watchlist = await Watchlist.find(query)
            .populate({
                path: 'auctionId',
                select: 'productName image highestBid reservePrice endTime'
            })
            .sort({ addedAt: -1 });
        
        res.json({
            watchlist,
            total: watchlist.length,
            watching: watchlist.filter(w => w.status === 'watching').length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Set price alert
exports.setPriceAlert = async (req, res) => {
    try {
        const userId = req.user.id;
        const { auctionId, targetPrice } = req.body;
        
        const watchlist = await Watchlist.findOne({ userId, auctionId });
        if (!watchlist) return res.status(404).json({ message: 'Not in watchlist' });
        
        watchlist.priceAlert = {
            enabled: true,
            targetPrice,
            alertSent: false
        };
        
        await watchlist.save();
        
        res.json({
            message: 'Price alert set',
            alert: watchlist.priceAlert
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Check and trigger price alerts (scheduled job)
exports.checkPriceAlerts = async () => {
    try {
        const watchlist = await Watchlist.find({
            'priceAlert.enabled': true,
            'priceAlert.alertSent': false
        }).populate('auctionId');
        
        for (const item of watchlist) {
            if (item.auctionId.highestBid >= item.priceAlert.targetPrice) {
                // Send notification
                await UserNotification.create({
                    userId: item.userId,
                    type: 'price-alert',
                    title: 'Price Alert',
                    message: `Auction "${item.auctionId.productName}" has reached your target price`,
                    auctionId: item.auctionId._id,
                    priority: 'high'
                });
                
                item.priceAlert.alertSent = true;
                await item.save();
            }
        }
    } catch (err) {
        console.error('Price alert error:', err);
    }
};

// Get watchlist analytics
exports.getWatchlistAnalytics = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const watchlist = await Watchlist.find({ userId }).populate('auctionId');
        
        const analytics = {
            totalWatched: watchlist.length,
            activeWatches: watchlist.filter(w => w.status === 'watching').length,
            won: watchlist.filter(w => w.status === 'won').length,
            lost: watchlist.filter(w => w.status === 'lost').length,
            avgTimeToDecision: calculateAvgTime(watchlist),
            mostWatched: watchlist.reduce((a, b) => 
                a.viewCount > b.viewCount ? a : b, watchlist[0])
        };
        
        res.json(analytics);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

function calculateAvgTime(watchlist) {
    if (watchlist.length === 0) return 0;
    
    const completedItems = watchlist.filter(w => 
        ['won', 'lost', 'expired'].includes(w.status)
    );
    
    if (completedItems.length === 0) return 0;
    
    const totalTime = completedItems.reduce((sum, item) => {
        return sum + (item.lastViewedAt - item.addedAt);
    }, 0);
    
    const hours = totalTime / (completedItems.length * 60 * 60 * 1000);
    return Math.round(hours);
}

module.exports = exports;
