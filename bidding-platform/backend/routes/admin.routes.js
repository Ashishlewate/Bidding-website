const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const auth = require('../middleware/auth.middleware');
const adminCheck = require('../middleware/admin.middleware');

// Protect all admin routes with Auth + Admin Check
router.use(auth, adminCheck);

// @route   GET api/admin/users
router.get('/users', adminController.getAllUsers);

// @route   GET api/admin/auctions
router.get('/auctions', adminController.getAllAuctions);

// @route   GET api/admin/stats
router.get('/stats', adminController.getDashboardStats);

// @route   GET api/admin/verifications/pending
router.get('/verifications/pending', adminController.getPendingVerifications);

// @route   POST api/admin/verify-seller
// @desc    Approve/Reject seller verification
router.post('/verify-seller', adminController.reviewSellerVerification);

// @route   DELETE api/admin/user/:id
router.delete('/user/:id', adminController.deleteUser);

// @route   DELETE api/admin/auction/:id
router.delete('/auction/:id', adminController.deleteAuction);

module.exports = router;