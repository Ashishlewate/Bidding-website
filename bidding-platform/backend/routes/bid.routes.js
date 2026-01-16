const express = require('express');
const router = express.Router();
const bidController = require('../controllers/bid.controller');
const auth = require('../middleware/auth.middleware');

// @route   POST api/bids
// @desc    Place a bid on an auction
// @access  Private
router.post('/', auth, bidController.placeBid);
// Guest bidding allowed without auth
router.post('/guest', bidController.placeBidGuest);

module.exports = router;