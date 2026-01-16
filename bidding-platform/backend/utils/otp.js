const nodemailer = require('nodemailer');

// OTP Configuration
const OTP_EXPIRY = 10 * 60 * 1000; // 10 minutes

// Configure Email Service
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASSWORD || 'your-app-password'
    }
});

// Generate random 6-digit OTP
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via Email
const sendOTPEmail = async (email, otp) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: email,
            subject: 'Your CyberBid OTP Verification Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #333;">Verify Your Email</h2>
                    <p style="font-size: 16px; color: #666;">Your OTP verification code is:</p>
                    <h1 style="color: #00ff88; font-size: 40px; letter-spacing: 10px; text-align: center; margin: 30px 0;">
                        ${otp}
                    </h1>
                    <p style="color: #999; font-size: 14px;">This code expires in 10 minutes.</p>
                    <p style="color: #999; font-size: 14px;">If you didn't request this, please ignore this email.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`✅ OTP sent to email: ${email}`);
        return true;
    } catch (err) {
        console.error('❌ Email send error:', err);
        return false;
    }
};

// Send OTP via SMS (using Twilio or similar - placeholder)
const sendOTPSMS = async (phone, otp) => {
    try {
        // Use Twilio or another SMS service
        // This is a placeholder - implement with your SMS provider
        console.log(`📱 SMS OTP sent to: ${phone} - OTP: ${otp}`);
        // Example with Twilio:
        // const twilio = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
        // await twilio.messages.create({
        //     body: `Your CyberBid OTP is: ${otp}. Valid for 10 minutes.`,
        //     from: process.env.TWILIO_PHONE,
        //     to: phone
        // });
        return true;
    } catch (err) {
        console.error('❌ SMS send error:', err);
        return false;
    }
};

// Verify OTP
const verifyOTP = (storedOTP, providedOTP, otpTimestamp) => {
    if (!storedOTP || !providedOTP) {
        return { valid: false, msg: 'OTP not found' };
    }

    if (storedOTP !== providedOTP) {
        return { valid: false, msg: 'Invalid OTP' };
    }

    const currentTime = Date.now();
    if (currentTime - otpTimestamp > OTP_EXPIRY) {
        return { valid: false, msg: 'OTP Expired' };
    }

    return { valid: true, msg: 'OTP Verified' };
};

module.exports = {
    generateOTP,
    sendOTPEmail,
    sendOTPSMS,
    verifyOTP,
    OTP_EXPIRY
};
