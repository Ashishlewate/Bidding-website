const Product = require('../models/Product');

// Add a new product (Seller only)
exports.createProduct = async (req, res) => {
    try {
        const { title, description, startingPrice, images, category } = req.body;

        const newProduct = new Product({
            seller: req.user?.id, // Optional seller for guests
            title,
            description,
            startingPrice,
            images,
            category
        });

        const product = await newProduct.save();
        res.json(product);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Get all products
exports.getAllProducts = async (req, res) => {
    try {
        const products = await Product.find().sort({ date: -1 });
        res.json(products);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Guest product creation (no auth)
exports.createProductGuest = async (req, res) => {
    try {
        const { title, description, startingPrice, images, category } = req.body;

        const newProduct = new Product({
            title,
            description,
            startingPrice,
            images,
            category
        });

        const product = await newProduct.save();
        res.json(product);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};