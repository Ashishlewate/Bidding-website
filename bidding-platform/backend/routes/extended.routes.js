const express = require('express');
const router = express.Router();
const extendedController = require('../controllers/extended.controller');

// ===== ESCROW WALLET ROUTES =====
router.post('/escrow/hold', extendedController.holdPaymentInEscrow);
router.post('/escrow/confirm-delivery', extendedController.confirmDelivery);
router.post('/escrow/release', extendedController.releasePaymentToSeller);
router.post('/escrow/refund', extendedController.refundToBuyer);

// ===== SELLER STRIKE ROUTES =====
router.post('/strikes/issue', extendedController.issueStrike);
router.get('/strikes/:sellerId', extendedController.getSellerStrikes);

// ===== BUYER COMMITMENT FEE ROUTES =====
router.post('/commitment-fee/charge', extendedController.chargeBuyerCommitmentFee);
router.post('/commitment-fee/refund', extendedController.refundCommitmentFee);

// ===== AUCTION INTELLIGENCE ROUTES =====
router.get('/intelligence/smart-bid/:auctionId', extendedController.getSmartBidSuggestion);
router.get('/intelligence/bid-heat/:auctionId', extendedController.getBidHeat);
router.post('/intelligence/update-viewers', extendedController.updateLiveViewers);

// ===== NOTIFICATION ROUTES =====
router.post('/notifications/send', extendedController.sendNotification);
router.get('/notifications/:userId', extendedController.getUserNotifications);

// ===== TRANSACTION RECEIPT ROUTES =====
router.post('/receipt/generate', extendedController.generateReceipt);

// ===== DEMO MODE ROUTES =====
router.post('/demo/toggle', extendedController.toggleDemoMode);
router.get('/demo/stats', extendedController.getDemoStats);

module.exports = router;
