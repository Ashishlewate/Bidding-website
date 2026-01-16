const express = require('express');
const router = express.Router();
const trustSafetyController = require('../controllers/trustsafety.controller');
const auctionFeaturesController = require('../controllers/auctionfeatures.controller');
const businessFeaturesController = require('../controllers/businessfeatures.controller');

// ===== BID CONFIDENCE SCORE ROUTES =====
router.get('/confidence/:userId', trustSafetyController.getBidConfidenceScore);
router.post('/confidence/update-win', trustSafetyController.updateBidConfidenceAfterWin);
router.post('/confidence/failed-payment', trustSafetyController.recordFailedPayment);
router.post('/confidence/dispute', trustSafetyController.recordDispute);

// ===== DEVICE FINGERPRINTING ROUTES =====
router.post('/device/register', trustSafetyController.registerDeviceFingerprint);
router.get('/device/check/:fingerprint', trustSafetyController.checkDeviceSuspicion);

// ===== AUCTION AUDIT LOG ROUTES =====
router.post('/audit/create', trustSafetyController.createAuditLog);
router.post('/audit/log-bid', trustSafetyController.logBidEvent);
router.get('/audit/:auctionId', trustSafetyController.getAuditLog);
router.get('/audit/:auctionId/pdf', trustSafetyController.exportAuditLogPDF);
router.post('/audit/:auctionId/flag', trustSafetyController.flagAuditLogForReview);

// ===== SHADOW BIDDING ROUTES =====
router.post('/shadow/process', trustSafetyController.processShadowBid);

// ===== TRUST BADGES ROUTES =====
router.get('/badges/:userId', trustSafetyController.getTrustBadges);

// ===== ANTI-SNIPING ROUTES =====
router.post('/anti-sniping/setup', auctionFeaturesController.setupAntiSniping);
router.post('/anti-sniping/check-and-extend', auctionFeaturesController.checkAndExtendAuction);
router.get('/anti-sniping/:auctionId', auctionFeaturesController.getAntiSnipingInfo);

// ===== SELLER PRICE BAND ROUTES =====
router.post('/price-band/set', auctionFeaturesController.setPriceBand);
router.get('/price-band/:auctionId', auctionFeaturesController.getPriceBandForBuyer);

// ===== BID HISTORY REPLAY ROUTES =====
router.post('/replay/create', auctionFeaturesController.createBidHistoryReplay);
router.post('/replay/add-bid', auctionFeaturesController.addBidToReplay);
router.get('/replay/:auctionId', auctionFeaturesController.getBidHistoryReplay);

// ===== PLATFORM FEE ROUTES =====
router.post('/fees/calculate', businessFeaturesController.calculateFees);
router.get('/fees/:auctionId', businessFeaturesController.getFeeBreakdown);
router.post('/fees/:auctionId/process', businessFeaturesController.processFeePayment);

// ===== FEATURED AUCTION BOOST ROUTES =====
router.post('/boost/create', businessFeaturesController.createBoost);
router.get('/boost/active', businessFeaturesController.getActiveBoosts);
router.get('/boost/homepage', businessFeaturesController.getHomepageFeatured);
router.post('/boost/track-metrics', businessFeaturesController.trackBoostMetrics);
router.get('/boost/analytics', businessFeaturesController.getBoostAnalytics);
router.delete('/boost/:auctionId', businessFeaturesController.cancelBoost);

module.exports = router;
