# OTP Authentication System - Implementation Guide

## Overview
Complete OTP-based authentication system with registration and forgot password flows for both email and phone verification.

---

## 🏗️ Architecture

### Two Main Flows

#### 1. **Registration with OTP** (2 Steps)
- **Step 1:** User submits registration form → OTP sent to email & phone
- **Step 2:** User verifies both OTPs → Account created

#### 2. **Forgot Password with OTP** (3 Steps)
- **Step 1:** User enters email → OTP sent to email & phone
- **Step 2:** User verifies OTP
- **Step 3:** User sets new password

---

## 📦 Files Created/Modified

### Backend Changes

#### **1. New File: `/backend/utils/otp.js`**
- `generateOTP()` - Generates 6-digit OTP
- `sendOTPEmail()` - Sends OTP via email (Nodemailer)
- `sendOTPSMS()` - Sends OTP via SMS (Twilio placeholder)
- `verifyOTP()` - Validates OTP and checks expiry (10 min)

#### **2. Updated: `/backend/models/User.js`**
Added fields:
```javascript
phone: String,
isEmailVerified: Boolean,
isPhoneVerified: Boolean,
registrationOTP: String,
registrationOTPTimestamp: Date,
resetOTP: String,
resetOTPTimestamp: Date,
resetEmail: String,
resetPhone: String
```

#### **3. Updated: `/backend/controllers/auth.controller.js`**
New methods:
- `requestRegistrationOTP()` - Step 1 of registration
- `verifyRegistrationOTP()` - Step 2 of registration
- `requestForgotPasswordOTP()` - Step 1 of password reset
- `verifyForgotPasswordOTP()` - Steps 2-3 of password reset

#### **4. Updated: `/backend/routes/auth.routes.js`**
New routes:
```
POST /api/auth/register/request-otp
POST /api/auth/register/verify-otp
POST /api/auth/forgot-password/request-otp
POST /api/auth/forgot-password/verify-otp
```

### Frontend Changes

#### **1. Updated: `/frontend/pages/register.html`**
- 2-step registration UI
- Email & phone OTP input fields
- Auto-advance OTP inputs
- Timer (2 min) with resend functionality

#### **2. New File: `/frontend/pages/forgot-password.html`**
- 3-step password reset UI
- OTP verification
- New password entry
- Back navigation between steps

#### **3. Updated: `/frontend/pages/login.html`**
- Added "Forgot Password?" link

---

## 🔧 Installation & Setup

### 1. Install Dependencies
```bash
cd backend
npm install nodemailer  # For email OTP
npm install twilio      # For SMS OTP (optional)
```

### 2. Environment Variables
Create `.env` file in `/backend`:
```env
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_jwt_secret

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# SMS Configuration (Twilio - Optional)
TWILIO_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE=+1234567890
```

### 3. Gmail Setup for Email OTP
1. Enable 2-Factor Authentication on your Gmail account
2. Create an **App Password** (not your regular password)
3. Use the **App Password** in `EMAIL_PASSWORD` env variable
4. [Google App Password Guide](https://support.google.com/accounts/answer/185833)

### 4. Twilio Setup for SMS (Optional)
1. Create account at [twilio.com](https://twilio.com)
2. Get SID, Auth Token, and Phone Number
3. Update environment variables

---

## 🔄 API Endpoints

### Registration Flow
```
POST /api/auth/register/request-otp
Body: { username, email, phone, password, role }
Response: { msg, email, phone }

POST /api/auth/register/verify-otp
Body: { email, emailOTP, phoneOTP }
Response: { token, user, msg }
```

### Login
```
POST /api/auth/login
Body: { email, password }
Response: { token, user }
```

### Forgot Password Flow
```
POST /api/auth/forgot-password/request-otp
Body: { email }
Response: { msg, email }

POST /api/auth/forgot-password/verify-otp
Body: { email, otp, newPassword, confirmPassword }
Response: { msg }
```

---

## 🧪 Testing

### Step 1: Start Backend
```bash
cd backend
node server.js
```

### Step 2: Test Registration
1. Go to `http://localhost:3000/frontend/pages/register.html`
2. Fill form with:
   - Username: testuser
   - Email: your-email@gmail.com
   - Phone: +1234567890
   - Password: test123
   - Role: user
3. Click "Request OTP"
4. Check your email and phone for OTP (or check console logs)
5. Enter both OTPs and verify

### Step 3: Test Forgot Password
1. Go to `http://localhost:3000/frontend/pages/forgot-password.html`
2. Enter your registered email
3. Check email for OTP
4. Verify OTP
5. Enter new password and confirm

---

## 🔐 Security Features

✅ **OTP Expiry** - 10 minutes  
✅ **Password Hashing** - bcryptjs (10 salt rounds)  
✅ **Phone Validation** - Supports international format  
✅ **Email Verification** - Professional HTML templates  
✅ **Error Handling** - Detailed validation messages  

---

## ⚙️ Customization

### Change OTP Expiry
In `/backend/utils/otp.js`:
```javascript
const OTP_EXPIRY = 10 * 60 * 1000; // Change 10 to desired minutes
```

### Change OTP Length
In `/backend/utils/otp.js`:
```javascript
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
    // For 8-digit OTP: Math.floor(10000000 + Math.random() * 90000000)
};
```

### Email Template
Customize in `/backend/utils/otp.js` in `sendOTPEmail()` function

### SMS Template
Customize in `/backend/utils/otp.js` in `sendOTPSMS()` function

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Email not sending | Check EMAIL_USER and EMAIL_PASSWORD in .env |
| OTP showing in console only | Use actual Twilio SID for SMS |
| "User already exists" on resend | Clear database or use different email |
| OTP expired | Timer defaults to 120 seconds (2 min) |
| CORS errors | Ensure backend running on correct port |

---

## 📱 Frontend UX Features

✅ Auto-advance OTP input fields  
✅ 2-minute countdown timer  
✅ Resend OTP button (disabled during countdown)  
✅ Back navigation between steps  
✅ Step indicators showing progress  
✅ Real-time validation messages  
✅ Mobile-responsive design  

---

## 🎯 Next Steps

1. **Email Service:** Update with your actual email provider
2. **SMS Service:** Integrate Twilio or your SMS provider
3. **Database:** Ensure MongoDB is running
4. **Testing:** Test with real email and phone numbers
5. **Deployment:** Add production-grade error handling

---

## 📝 Notes

- OTP is currently stored in User database (temporary storage)
- In production, use Redis for temporary OTP storage
- SMS sending is a placeholder (integrate with Twilio)
- Email requires Gmail app password (not regular password)

---

## 🔗 Related Resources

- [Nodemailer Documentation](https://nodemailer.com/)
- [Twilio Documentation](https://www.twilio.com/docs/)
- [bcryptjs Documentation](https://www.npmjs.com/package/bcryptjs)
- [JWT Documentation](https://www.npmjs.com/package/jsonwebtoken)

