const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const trustController = require('../controllers/trust.controller'); // Added Trust Controller
const auth = require('../middleware/auth.middleware');

// ===== REGISTRATION WITH OTP =====
// @route   POST api/auth/register/request-otp
// @desc    Request OTP for registration (Step 1)
// @access  Public
router.post('/register/request-otp', authController.requestRegistrationOTP);

// @route   POST api/auth/register/verify-otp
// @desc    Verify OTP and complete registration (Step 2)
// @access  Public
router.post('/register/verify-otp', authController.verifyRegistrationOTP);

// ===== LOGIN =====
// @route   POST api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', authController.login);

// ===== FORGOT PASSWORD WITH OTP =====
// @route   POST api/auth/forgot-password/request-otp
// @desc    Request OTP for password reset (Step 1)
// @access  Public
router.post('/forgot-password/request-otp', authController.requestForgotPasswordOTP);

// @route   POST api/auth/forgot-password/verify-otp
// @desc    Verify OTP and reset password (Step 2)
// @access  Public
router.post('/forgot-password/verify-otp', authController.verifyForgotPasswordOTP);

// @route   GET api/auth/user
// @desc    Get current user data
// @access  Private
router.get('/user', auth, (req, res) => {
    res.send(req.user);
});

// ===== SELLER VERIFICATION ROUTES =====
// @route   POST api/auth/seller/verify/submit
// @desc    Initialize seller verification process
// @access  Private
router.post('/seller/verify/submit', auth, trustController.initiateSellersVerification);

// @route   POST api/auth/seller/verify/documents
// @desc    Submit verification documents (ID, GST, etc)
// @access  Private
router.post('/seller/verify/documents', auth, trustController.submitVerificationDocuments);

// @route   GET api/auth/seller/:sellerId/trust-profile
// @desc    Get public trust profile of a seller
// @access  Public
router.get('/seller/:sellerId/trust-profile', trustController.getSellerTrustProfile);

module.exports = router;