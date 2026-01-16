const express = require('express');
const router = express.Router();
const reputationController = require('../controllers/reputation.controller');
const auth = require('../middleware/auth.middleware');

// @route   POST api/reputation/complete
// @desc    Rate seller and close transaction
// @access  Private
router.post('/complete', auth, reputationController.completeLifecycle);

module.exports = router;