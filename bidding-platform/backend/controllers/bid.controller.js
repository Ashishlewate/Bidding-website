const Bid = require('../models/Bid');
const Auction = require('../models/Auction');
const User = require('../models/User'); // Added User model
const FraudDetectionEngine = require('./fraudDetection.controller'); // Added Fraud Engine
const UserNotification = require('../models/UserNotification'); // Added Notifications

function getTimeRemaining(endTime) {
  const total = Date.parse(endTime) - Date.parse(new Date());
  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  return `${hours}h ${minutes}m ${seconds}s`;
}

exports.placeBid = async (req, res) => {
    try {
        const { auctionId, amount } = req.body;
        const bidderId = req.user?.id; // User ID from auth middleware (may be undefined for guests)

        // VALIDATION 1: Check if amount is provided
        if (!amount || amount === null || amount === undefined) {
            return res.status(400).json({ msg: 'Bid amount is required' });
        }

        // VALIDATION 2: Convert to number and check if valid
        const bidAmount = Number(amount);
        if (isNaN(bidAmount)) {
            return res.status(400).json({ msg: 'Invalid bid amount. Must be a number.' });
        }

        // VALIDATION 3: Check for zero or negative bids
        if (bidAmount <= 0) {
            return res.status(400).json({ msg: 'Bid amount must be greater than ₹0' });
        }

        // ✅ SECURITY: RUN FRAUD CHECK FIRST
        // This checks for rapid bidding, self-bidding, price deviation, etc.
           const fraudCheck = await FraudDetectionEngine.checkSuspiciousBidding(
               bidderId || 'guest', 
             auctionId, 
             bidAmount
        );
         
        if (fraudCheck.isSuspicious) {
             const action = FraudDetectionEngine.getAutoAction(fraudCheck.riskScore);
             
             // CRITICAL: Block user if score is too high (80+)
             if (action === 'block-user') {
                                 if (bidderId) {
                                     await User.findByIdAndUpdate(bidderId, { accountStatus: 'blocked' });
                                 }
                 return res.status(403).json({ message: 'Your account has been suspended due to suspicious activity.' });
             }
             
             // Reject bid if risk is high (40+)
             if (action === 'reject-bid') {
                 return res.status(400).json({ 
                     message: fraudCheck.violations[0].message + " (Risk Score: " + fraudCheck.riskScore + ")",
                     riskScore: fraudCheck.riskScore
                 });
             }
             
             // WARN action: continue but log warning
             if (bidderId) await UserNotification.create({
                 userId: bidderId,
                 type: 'system-alert',
                 message: `Warning: ${fraudCheck.violations[0].message}`,
                 priority: 'high'
             });
        }

        const auction = await Auction.findById(auctionId);
        if (!auction) return res.status(404).json({ msg: 'Auction not found' });

        if (new Date() > auction.endTime) {
            return res.status(400).json({ msg: 'Auction has ended' });
        }

        // VALIDATION: Bid must be higher than current bid
        if (bidAmount <= auction.currentBid) {
            return res.status(400).json({ 
                msg: `Bid must be higher than current bid of ₹${auction.currentBid}`,
                currentBid: auction.currentBid,
                minimumBid: auction.currentBid + 100
            });
        }

        // VALIDATION: Maximum bid limit (₹10 crore)
        if (bidAmount > 100000000) {
            return res.status(400).json({ msg: 'Bid amount cannot exceed ₹10,00,00,000' });
        }

        // Create Bid
        const newBid = new Bid({
            auction: auctionId,
            bidder: bidderId || undefined,
            amount: bidAmount,
            fraudRiskScore: fraudCheck.riskScore || 0 // Store risk score
        });

        await newBid.save();

        // SHADOW BIDDING: If risk is between 60-80, we accept the bid but DO NOT update the auction price
        // This traps the bot/fraudster into thinking they are winning
        const isShadow = fraudCheck.riskScore >= 60 && fraudCheck.riskScore < 80;

        if (!isShadow) {
            // Update Auction current price ONLY if real bid
            auction.currentBid = bidAmount;

            // ✅ ANTI-SNIPING LOGIC (Tier 2 Feature)
            // If bid is placed in the last 30 seconds, extend auction by 15 seconds
            const timeDifference = new Date(auction.endTime).getTime() - Date.now();
            if (timeDifference < 30000 && timeDifference > 0) { // Less than 30s remaining
                const extensionTime = 15000; // 15 seconds
                auction.endTime = new Date(new Date(auction.endTime).getTime() + extensionTime);
                
                // Add system notification about extension (optional but good for debugging)
                console.log(`[ANTI-SNIPING] Auction ${auctionId} extended by 15s`);
            }

            await auction.save();

            // ✅ ALERT: NOTIFY PREVIOUS BIDDER (OUTBID ALERT)
            // Find who held the previous highest bid
            const previousHighestBid = await Bid.findOne({ auction: auctionId, _id: { $ne: newBid._id } })
                .sort({ amount: -1 });

            if (previousHighestBid && previousHighestBid.bidder && bidderId && previousHighestBid.bidder.toString() !== bidderId) {
                await UserNotification.create({
                    userId: previousHighestBid.bidder,
                    type: 'outbid',
                    title: 'You\'ve been outbid!',
                    message: `New bid: ₹${bidAmount} on ${auction.title}. You have ${getTimeRemaining(auction.endTime)} to bid again!`,
                    auctionId,
                    priority: 'high',
                    read: false
                });
            }
        } else {
             console.log(`[SHADOW BID] Accepted bid from ${bidderId} but did not update price due to risk score ${fraudCheck.riskScore}`);
        }

        res.json({
            success: true,
            bid: newBid,
            message: `Bid of ₹${bidAmount} placed successfully!`
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};

// Get all bids for a specific auction
exports.getBidsForAuction = async (req, res) => {
    try {
        const bids = await Bid.find({ auction: req.params.auctionId })
            .sort({ time: -1 })
            .populate('bidder', 'username'); // Show bidder name
        res.json(bids);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Guest bid (no auth)
exports.placeBidGuest = async (req, res) => {
    // Proxy to placeBid but without auth requirement
    req.user = undefined;
    return exports.placeBid(req, res);
};