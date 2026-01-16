const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth.middleware');

// Import Models Directly
const Auction = require('../models/Auction');
const Product = require('../models/Product');

// TEST ROUTE (To prove the file updated)
console.log("✅ Auction Routes Loaded Successfully");

// ==========================================
// 1. GET ALL AUCTIONS (Public)
// ==========================================
router.get('/', async (req, res) => {
    try {
        const auctions = await Auction.find()
            .populate('product')
            .sort({ createdAt: -1 });
        res.json(auctions);
    } catch (err) {
        console.error("❌ Error fetching auctions:", err.message);
        res.status(500).send('Server Error');
    }
});

// ==========================================
// 2. CREATE AUCTION (Login Required)
// ==========================================
router.post('/', auth, async (req, res) => {
    try {
        const { product, endTime } = req.body;
        console.log("🚀 Creating Auction for Product ID:", product);

        // Validate ID format
        if (!mongoose.Types.ObjectId.isValid(product)) {
            return res.status(400).json({ msg: 'Invalid Product ID format' });
        }

        // Check if product exists
        const productObj = await Product.findById(product);
        if (!productObj) {
            return res.status(404).json({ msg: 'Product not found' });
        }

        // Create the Auction
        const now = new Date();
        const auctionEnd = new Date(endTime);
        
        const auction = new Auction({
            product,
            seller: req.user.id,
            startTime: now,
            endTime: auctionEnd,
            currentBid: productObj.startingPrice
        });

        await auction.save();
        console.log("✅ Auction Created Successfully!");
        res.status(201).json(auction);

    } catch (err) {
        console.error("🔥 Server Error:", err.message);
        res.status(500).send('Server Error');
    }
});

// ==========================================
// 3. CREATE AUCTION (Guest - No Auth)
// ==========================================
router.post('/guest', async (req, res) => {
    try {
        const { product, endTime } = req.body;
        if (!mongoose.Types.ObjectId.isValid(product)) {
            return res.status(400).json({ msg: 'Invalid Product ID format' });
        }

        const productObj = await Product.findById(product);
        if (!productObj) {
            return res.status(404).json({ msg: 'Product not found' });
        }

        const now = new Date();
        const auctionEnd = endTime ? new Date(endTime) : new Date(now.getTime() + 24 * 60 * 60 * 1000); // default 24h

        const auction = new Auction({
            product,
            startTime: now,
            endTime: auctionEnd,
            currentBid: productObj.startingPrice,
            status: 'active'
        });

        await auction.save();
        res.status(201).json(auction);
    } catch (err) {
        console.error('🔥 Server Error (guest auction):', err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;