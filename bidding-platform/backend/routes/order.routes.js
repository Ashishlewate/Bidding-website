const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const auth = require('../middleware/auth.middleware');

// @route   POST api/orders
// @desc    Create order from won auction
// @access  Private
router.post('/', auth, orderController.createOrder);

// @route   GET api/orders
// @desc    Get logged in user's orders
// @access  Private
router.get('/', auth, orderController.getMyOrders);

// @route   POST api/orders/confirm-delivery/:id
// @desc    Buyer confirms delivery (sets status to delivered)
// @access  Private
router.post('/confirm-delivery/:id', auth, orderController.confirmDelivery);

module.exports = router;