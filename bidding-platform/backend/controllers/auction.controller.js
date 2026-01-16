const Auction = require('../models/Auction');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// 1. CREATE AUCTION (The Robust Version)
exports.createAuction = async (req, res) => {
    try {
        const { product, endTime } = req.body;
        console.log("------------------------------------------");
        console.log("🚀 AUCTION ATTEMPT");
        console.log("📦 Received Product ID:", product);

        // Validate ID format
        if (!mongoose.Types.ObjectId.isValid(product)) {
            console.log("❌ INVALID ID FORMAT");
            return res.status(400).json({ msg: 'Invalid Product ID format' });
        }

        // Search for product
        const productObj = await Product.findById(product);
        if (!productObj) {
            console.log("❌ PRODUCT NOT FOUND IN DB");
            return res.status(404).json({ msg: 'Product not found in database' });
        }

        console.log("✅ PRODUCT FOUND:", productObj.title);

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
        console.log("🎉 AUCTION LIVE!");
        res.status(201).json(auction);

    } catch (err) {
        console.error("🔥 SERVER ERROR:", err.message);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};

// 2. GET ALL AUCTIONS (This was missing!)
exports.getAllAuctions = async (req, res) => {
    try {
        // Fetch all auctions and populate the 'product' details (image, title, etc.)
        const auctions = await Auction.find()
            .populate('product') 
            .sort({ createdAt: -1 }); // Newest first
            
        res.json(auctions);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// 3. GET SINGLE AUCTION (Optional, good to have)
exports.getAuctionById = async (req, res) => {
    try {
        const auction = await Auction.findById(req.params.id).populate('product');
        if (!auction) return res.status(404).json({ msg: 'Auction not found' });
        res.json(auction);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};