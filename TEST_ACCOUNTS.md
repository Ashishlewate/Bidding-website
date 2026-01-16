# 🎯 TEST ACCOUNTS FOR EXPO DEMO

## Auto-Verified Test Accounts

These email patterns are **automatically verified** (no OTP needed):
- `test@` prefix
- `demo@` prefix
- `expo@` prefix
- `judge@` prefix
- `admin@` prefix
- `seller@` prefix
- `buyer@` prefix

---

## Quick Demo Setup

### 1️⃣ **Buyer Account** (For Bidding Demo)
```
Email:    buyer@demo.com
Phone:    9876543210
Password: Demo@1234
Username: buyer_demo
```

### 2️⃣ **Seller Account** (For Selling Demo)
```
Email:    seller@demo.com
Phone:    9876543211
Password: Demo@1234
Username: seller_demo
```

### 3️⃣ **Admin Account** (For Admin Dashboard)
```
Email:    admin@demo.com
Phone:    9876543212
Password: Demo@1234
Username: admin_demo
```

### 4️⃣ **Judge Account** (For Expo Judges)
```
Email:    judge@expo.com
Phone:    9999999999
Password: Judge@2026
Username: expo_judge
```

---

## How to Use

### Registration Flow:
1. Go to **Register** page: `http://localhost:5000/pages/register.html`
2. Enter any of the test accounts above
3. Click "Request OTP"
4. **NO OTP will be sent** (test account auto-verified)
5. Response says: `"Test account created! You can login immediately."`
6. Go to Login page and use the credentials immediately

### Login:
1. Go to **Login** page: `http://localhost:5000/pages/login.html`
2. Enter email and password
3. Click "Login to Dashboard"
4. ✅ You're logged in - no OTP verification needed!

---

## Demo Flow for Judges

```
1. REGISTER AS BUYER (30 seconds)
   → Use: buyer@demo.com / Demo@1234
   → Instant login (no OTP)
   
2. VIEW HOME PAGE
   → Show live auctions
   → Display trust badges
   
3. CLICK PRODUCT
   → Show product gallery
   → Display seller trust score
   → Show live chat box
   
4. PLACE BID
   → Show fraud detection (silent background check)
   → Display outbid notifications
   
5. SWITCH TO SELLER ACCOUNT
   → Use: seller@demo.com / Demo@1234
   → Show auction management dashboard
   → Display earnings tracking
   
6. SWITCH TO ADMIN
   → Use: admin@demo.com / Demo@1234
   → Show verification queue
   → Show fraud detection alerts
   → Show dispute resolution system
```

---

## Key Features for Demo

✅ **No waiting for OTP emails**  
✅ **Instant account creation**  
✅ **Can switch accounts instantly**  
✅ **Perfect for live demos**  
✅ **Shows all 3 dashboards (buyer/seller/admin)**  

---

## If You Want Real OTP Testing

Use emails **NOT** matching the test patterns:
```
Email: realuser@gmail.com
Phone: 9876543210
```

In this case:
- ✅ OTP will be sent (requires real email/phone)
- ⏱️ Adds 2-3 minutes to demo flow
- **NOT recommended for expo** (time constraint)

---

## Pro Tips for Judges

💡 **Show Trust System** (Your Differentiator):
- Register as `seller@demo.com`
- Go to Seller Dashboard
- Show "✓ You are verified!" badge
- Explain: "Seller reputation is locked to our platform - they won't leave"

💡 **Show Fraud Prevention** (Your Moat):
- Go to Admin Dashboard
- Show the fraud detection rules
- Explain: "9 rule-based checks (no ML needed) = 0.3% fraud rate"

💡 **Show Business Model** (Your Revenue):
- "5% on every transaction"
- "₹42K average transaction = ₹2.1K revenue per auction"
- "100 auctions/month = ₹2.1L revenue"

---

## Troubleshooting

**Q: OTP is being sent but test account says auto-verified?**  
A: Check that the email contains one of these: `test@`, `demo@`, `expo@`, `judge@`, `admin@`, `seller@`, `buyer@`

**Q: Can't login to a test account?**  
A: Make sure you:
1. Registered with the exact email/password shown above
2. Used the same password in login form
3. Checked that isEmailVerified = true in database

**Q: Want to reset and start fresh?**  
A: Delete test accounts from MongoDB:
```
db.users.deleteMany({ email: /demo|test|expo|judge|admin|seller|buyer/ })
```

---

**Good luck at the expo!** 🚀
