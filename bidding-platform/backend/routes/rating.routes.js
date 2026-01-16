const express = require('express');
const router = express.Router();
const ratingController = require('../controllers/rating.controller');
const auth = require('../middleware/auth.middleware');

// @route   POST api/rating
// @desc    Rate a user (Seller)
// @access  Private
router.post('/', auth, ratingController.rateUser);

module.exports = router;