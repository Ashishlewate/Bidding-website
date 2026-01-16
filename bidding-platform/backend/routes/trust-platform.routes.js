const express = require('express');
const router = express.Router();
const trustController = require('../controllers/trust.controller');
const notificationController = require('../controllers/notification.controller');
const disputeController = require('../controllers/dispute.controller');
const watchlistController = require('../controllers/watchlist.controller');
const auth = require('../middleware/auth.middleware');

// ========== SELLER TRUST & VERIFICATION ==========
router.post('/verify/initiate', auth, trustController.initiateSellersVerification);
router.post('/verify/documents', auth, trustController.submitVerificationDocuments);
router.get('/verify/profile/:sellerId', trustController.getSellerTrustProfile);
router.post('/verify/metrics', trustController.updateSellerMetrics);
router.get('/protection/:orderId', trustController.getBuyerProtectionStatus);

// ========== NOTIFICATIONS ==========
router.post('/notifications', auth, notificationController.createNotification);
router.get('/notifications', auth, notificationController.getUserNotifications);
router.put('/notifications/:notificationId/read', auth, notificationController.markAsRead);
router.put('/notifications/read-all', auth, notificationController.markAllAsRead);
router.post('/notifications/preferences', auth, notificationController.updateNotificationPreferences);
router.post('/notifications/batch', auth, notificationController.sendBatchNotification);

// ========== DISPUTES & RESOLUTION ==========
router.post('/disputes/open', auth, disputeController.openDispute);
router.post('/disputes/:disputeId/respond', auth, disputeController.respondToDispute);
router.post('/disputes/:disputeId/resolve', auth, disputeController.resolveDispute);
router.get('/disputes/:disputeId', auth, disputeController.getDispute);
router.get('/disputes', auth, disputeController.getUserDisputes);
router.post('/disputes/:disputeId/appeal', auth, disputeController.appealDispute);

// ========== WATCHLIST ==========
router.post('/watchlist/:auctionId', auth, watchlistController.addToWatchlist);
router.delete('/watchlist/:auctionId', auth, watchlistController.removeFromWatchlist);
router.get('/watchlist', auth, watchlistController.getWatchlist);
router.post('/watchlist/:auctionId/alert', auth, watchlistController.setPriceAlert);
router.get('/watchlist/analytics', auth, watchlistController.getWatchlistAnalytics);

module.exports = router;
