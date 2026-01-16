const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const auth = require('../middleware/auth.middleware');

// @route   GET api/products
// @desc    Get all products
// @access  Public
router.get('/', productController.getAllProducts);

// @route   POST api/products
// @desc    Create a product
// @access  Private (Sellers only)
router.post('/', auth, productController.createProduct);
// Guest listing creation
router.post('/guest', productController.createProductGuest);

module.exports = router;