const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { generateOTP, sendOTPEmail, sendOTPSMS, verifyOTP } = require('../utils/otp');

// Helper to generate token
const generateToken = (id, role) => {
    return jwt.sign({ user: { id, role } }, process.env.JWT_SECRET, { expiresIn: '1h' });
};

// Helper to check if email is test account (auto-verify for demo)
const isTestAccount = (email) => {
    const testPatterns = ['test@', 'demo@', 'expo@', 'judge@', 'admin@', 'seller@', 'buyer@'];
    return testPatterns.some(pattern => email.toLowerCase().includes(pattern));
};

// ===== REGISTRATION FLOW (WITH OTP) =====

// Step 1: Request Registration OTP
exports.requestRegistrationOTP = async (req, res) => {
    try {
        const { email, phone, username, password } = req.body;

        // Validate inputs
        if (!email || !phone || !username || !password) {
            return res.status(400).json({ msg: 'Missing required fields' });
        }

        // Check if user already exists
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ msg: 'Email already registered' });
        }

        // Check if test account (auto-verify for expo/demo)
        const isTest = isTestAccount(email);
        
        // Generate OTP (still generate for security, but test accounts skip verification)
        const otp = isTest ? '000000' : generateOTP();
        const otpTimestamp = Date.now();

        // Only send OTP if NOT a test account
        if (!isTest) {
            const emailSent = await sendOTPEmail(email, otp);
            const smsSent = await sendOTPSMS(phone, otp);

            if (!emailSent || !smsSent) {
                return res.status(500).json({ msg: 'Failed to send OTP. Please try again.' });
            }
        }

        // Store OTP temporarily in session or cache (using User document for now)
        // Note: In production, use Redis for temporary OTP storage
        let tempUser = await User.findOne({ email });
        if (!tempUser) {
            tempUser = new User({
                username,
                email,
                phone,
                password, // Will be hashed during OTP verification
                role: 'user', // Default role - users can both bid and sell
                registrationOTP: otp,
                registrationOTPTimestamp: otpTimestamp,
                // Auto-verify test accounts
                isEmailVerified: isTest,
                isPhoneVerified: isTest
            });
            await tempUser.save();
        } else {
            tempUser.registrationOTP = otp;
            tempUser.registrationOTPTimestamp = otpTimestamp;
            tempUser.isEmailVerified = isTest;
            tempUser.isPhoneVerified = isTest;
            await tempUser.save();
        }

        res.status(200).json({ 
            msg: isTest ? 'Test account created! You can login immediately.' : 'OTP sent successfully to email and phone',
            email: email,
            phone: phone,
            isTestAccount: isTest,
            testOTP: isTest ? '000000 (Email) and 000000 (Phone)' : undefined
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};

// Step 2: Verify OTP and Complete Registration
exports.verifyRegistrationOTP = async (req, res) => {
    try {
        const { email, emailOTP, phoneOTP } = req.body;

        if (!email || !emailOTP || !phoneOTP) {
            return res.status(400).json({ msg: 'Missing OTP values' });
        }

        // Find the temporary user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ msg: 'Registration request not found. Please start registration again.' });
        }

        // Check if test account - auto-verify
        const isTest = isTestAccount(email);
        
        // Verify Email OTP (skip verification for test accounts)
        if (!isTest) {
            const emailVerification = verifyOTP(user.registrationOTP, emailOTP, user.registrationOTPTimestamp);
            if (!emailVerification.valid) {
                return res.status(400).json({ msg: `Email OTP: ${emailVerification.msg}` });
            }

            // Verify Phone OTP (same OTP for both for simplicity, or use different ones)
            const phoneVerification = verifyOTP(user.registrationOTP, phoneOTP, user.registrationOTPTimestamp);
            if (!phoneVerification.valid) {
                return res.status(400).json({ msg: `Phone OTP: ${phoneVerification.msg}` });
            }
        }

        // Hash password before saving
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(user.password, salt);

        // Mark as verified
        user.isEmailVerified = true;
        user.isPhoneVerified = true;
        user.registrationOTP = null;
        user.registrationOTPTimestamp = null;

        await user.save();

        // Generate Token
        const token = generateToken(user._id, user.role);

        res.status(201).json({ 
            msg: 'Account created successfully!',
            token, 
            user: { 
                id: user._id, 
                username: user.username, 
                email: user.email,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
                isPhoneVerified: user.isPhoneVerified
            } 
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};

// ===== LOGIN (ORIGINAL - NO CHANGES) =====

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        // Check if verified
        if (!user.isEmailVerified || !user.isPhoneVerified) {
            return res.status(400).json({ msg: 'Please verify your email and phone first' });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        // Generate Token
        const token = generateToken(user._id, user.role);

        res.json({ 
            token, 
            user: { 
                id: user._id, 
                username: user.username, 
                email: user.email,
                role: user.role 
            } 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// ===== FORGOT PASSWORD FLOW (WITH OTP) =====

// Step 1: Request Forgot Password OTP
exports.requestForgotPasswordOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ msg: 'Email is required' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        // Generate OTP
        const otp = generateOTP();
        const otpTimestamp = Date.now();

        // Send OTP via Email
        const emailSent = await sendOTPEmail(email, otp);
        if (!emailSent) {
            return res.status(500).json({ msg: 'Failed to send OTP. Please try again.' });
        }

        // Store OTP for password reset
        user.resetOTP = otp;
        user.resetOTPTimestamp = otpTimestamp;
        user.resetEmail = email;
        if (user.phone) {
            // Also send to SMS if phone exists
            await sendOTPSMS(user.phone, otp);
            user.resetPhone = user.phone;
        }

        await user.save();

        res.status(200).json({ 
            msg: 'OTP sent to your registered email',
            email: email
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};

// Step 2: Verify OTP and Reset Password
exports.verifyForgotPasswordOTP = async (req, res) => {
    try {
        const { email, otp, newPassword, confirmPassword } = req.body;

        if (!email || !otp || !newPassword || !confirmPassword) {
            return res.status(400).json({ msg: 'Missing required fields' });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({ msg: 'Passwords do not match' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        // Verify OTP
        const otpVerification = verifyOTP(user.resetOTP, otp, user.resetOTPTimestamp);
        if (!otpVerification.valid) {
            return res.status(400).json({ msg: `OTP: ${otpVerification.msg}` });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);

        // Clear OTP fields
        user.resetOTP = null;
        user.resetOTPTimestamp = null;
        user.resetEmail = null;
        user.resetPhone = null;

        await user.save();

        res.status(200).json({ 
            msg: 'Password reset successfully! Please login with your new password.'
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server Error', error: err.message });
    }
};