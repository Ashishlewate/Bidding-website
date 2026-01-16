const express = require('express');
const router = express.Router();
const checkoutController = require('../controllers/checkout.controller');
const auth = require('../middleware/auth.middleware');

// @route   POST api/checkout/pay
// @desc    Process payment for an order
// @access  Private
router.post('/pay', auth, checkoutController.processPayment);

module.exports = router;