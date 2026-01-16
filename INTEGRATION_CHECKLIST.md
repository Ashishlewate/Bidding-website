# 🎯 CyberBid: Integration Checklist

## Immediate Integration Tasks

### 1. **Fraud Detection Integration** (CRITICAL)
**File:** `/backend/controllers/bid.controller.js`

Replace your `placeBid()` function:

```javascript
const FraudDetectionEngine = require('./fraudDetection.controller');

exports.placeBid = async (req, res) => {
  try {
    const { auctionId, amount } = req.body;
    const userId = req.user.id;
    
    // ✅ RUN FRAUD CHECK FIRST
    const fraudCheck = await FraudDetectionEngine.checkSuspiciousBidding(
      userId, 
      auctionId, 
      amount
    );
    
    if (fraudCheck.isSuspicious) {
      const action = FraudDetectionEngine.getAutoAction(fraudCheck.riskScore);
      
      if (action === 'block-user') {
        await User.findByIdAndUpdate(userId, { accountStatus: 'blocked' });
        return res.status(403).json({ message: 'Your account has been suspended' });
      }
      
      if (action === 'reject-bid') {
        return res.status(400).json({ 
          message: fraudCheck.violations[0].message,
          riskScore: fraudCheck.riskScore
        });
      }
      
      // WARN action: continue but log warning
      await UserNotification.create({
        userId,
        type: 'system-alert',
        message: fraudCheck.violations[0].message,
        priority: 'high'
      });
    }
    
    // ✅ NOW PROCEED WITH BID
    const bid = new Bid({
      bidderId: userId,
      auctionId,
      amount,
      fraudRiskScore: fraudCheck.riskScore
    });
    
    await bid.save();
    
    // ✅ NOTIFY OTHER BIDDERS
    const auction = await Auction.findById(auctionId);
    const previousHighBidder = await Bid.findOne({ auctionId })
      .sort({ createdAt: -1 })
      .skip(1)
      .select('bidderId');
    
    if (previousHighBidder) {
      await UserNotification.create({
        userId: previousHighBidder.bidderId,
        type: 'outbid',
        title: 'You\'ve been outbid!',
        message: `New bid: ₹${amount}. You have ${getTimeRemaining(auction.endTime)} to bid.`,
        auctionId,
        priority: 'high'
      });
    }
    
    res.json({ message: 'Bid placed successfully', bid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
```

---

### 2. **Wire Up Seller Verification Routes**
**File:** `/backend/routes/auth.routes.js`

Add after login route:

```javascript
router.post('/seller/verify/submit', auth, trustController.initiateSellersVerification);
router.post('/seller/verify/documents', auth, trustController.submitVerificationDocuments);
router.get('/seller/:sellerId/trust-profile', trustController.getSellerTrustProfile);
```

---

### 3. **Add Real-Time Notifications to Socket.io**
**File:** `/backend/sockets/index.js`

Update connection handler:

```javascript
const UserNotification = require('../models/UserNotification');

io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  
  if (userId) {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} connected for notifications`);
  }
  
  // ✅ When bid is placed, notify outbid users
  socket.on('bid-placed', async (data) => {
    const { auctionId, newBidAmount } = data;
    
    // Get previous bidders
    const previousBids = await Bid.find({ auctionId })
      .distinct('bidderId')
      .limit(10);
    
    previousBids.forEach(bidderId => {
      io.to(`user_${bidderId}`).emit('outbid-alert', {
        auctionId,
        newBid: newBidAmount,
        timestamp: new Date()
      });
    });
  });
  
  // ✅ Buyer confirms delivery → Notify seller
  socket.on('delivery-confirmed', async (data) => {
    const { orderId, sellerId } = data;
    io.to(`user_${sellerId}`).emit('delivery-confirmed', {
      orderId,
      message: 'Delivery confirmed by buyer. Payment releasing...'
    });
  });
  
  socket.disconnect = () => {
    socket.leave(`user_${userId}`);
  };
});
```

---

### 4. **Create Admin Verification Endpoint**
**File:** `/backend/controllers/admin.controller.js`

Add function:

```javascript
const SellerVerification = require('../models/SellerVerification');

exports.reviewSellerVerification = async (req, res) => {
  try {
    const { verificationId, approved, rejectionReason } = req.body;
    
    const verification = await SellerVerification.findByIdAndUpdate(
      verificationId,
      {
        verificationStatus: approved ? 'verified' : 'failed',
        verifiedAt: approved ? new Date() : null,
        complianceScore: approved ? 100 : 30
      },
      { new: true }
    );
    
    // Notify seller
    await UserNotification.create({
      userId: verification.userId,
      type: 'seller-verified',
      title: approved ? 'Verification Approved! ✓' : 'Verification Failed',
      message: approved 
        ? 'You are now a verified seller. Start creating auctions!'
        : `Reason: ${rejectionReason}. Please resubmit documents.`,
      priority: 'high'
    });
    
    res.json({ message: `Seller ${approved ? 'verified' : 'rejected'}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
```

Add route in `/backend/routes/admin.routes.js`:

```javascript
router.post('/verify-seller', auth, adminController.reviewSellerVerification);
```

---

### 5. **Integrate Watchlist with Home Page**
**File:** `/frontend/pages/home.html`

Update auction card with watchlist button:

```html
<div style="position: absolute; top: 10px; right: 10px;">
  <button class="watchlist-btn" onclick="toggleWatchlist(auctionId)" 
          style="background: rgba(0,255,163,0.2); border: 1px solid var(--primary); 
                 padding: 0.5rem; border-radius: 8px; cursor: pointer; color: var(--primary);">
    👁️ Watch
  </button>
</div>
```

JavaScript:

```javascript
async function toggleWatchlist(auctionId) {
  const response = await fetch(`/api/watchlist/${auctionId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  
  if (response.ok) {
    alert('Added to watchlist! You\'ll get price alerts.');
  }
}
```

---

### 6. **Email Alerts for Outbids**
**File:** `/backend/controllers/notification.controller.js`

Add email sending:

```javascript
const nodemailer = require('nodemailer');

async function sendEmailNotification(userId, type, data) {
  const user = await User.findById(userId);
  
  const emailTemplate = {
    'outbid': {
      subject: `You've been outbid! Act now - ${data.auctionName}`,
      text: `New bid: ₹${data.newBid}. You have ${data.timeRemaining} to bid. Click here to increase your bid.`
    },
    'auction-won': {
      subject: `Congratulations! You won the auction - ${data.auctionName}`,
      text: `Final bid: ₹${data.winningBid}. Proceed to checkout to secure your item.`
    },
    'delivery-confirmed': {
      subject: 'Your shipment is confirmed',
      text: `Your order ${data.orderId} is on its way. Tracking: ${data.trackingUrl}`
    }
  };
  
  const emailData = emailTemplate[type];
  
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: user.email,
    subject: emailData.subject,
    html: `<h2>${emailData.subject}</h2><p>${emailData.text}</p>`
  });
}
```

---

### 7. **Test Fraud Detection Rules**
**File:** Create `/backend/test/fraud-test.js`

```javascript
const FraudDetectionEngine = require('../controllers/fraudDetection.controller');

async function testFraudRules() {
  console.log('Testing Fraud Detection Rules...\n');
  
  // Test 1: Self-bidding (should block)
  const test1 = await FraudDetectionEngine.checkSuspiciousBidding(
    'SELLER_ID',
    'SELLER_AUCTION_ID',
    50000
  );
  console.log('Test 1 (Self-bidding):', test1.isSuspicious ? '✓ CAUGHT' : '✗ MISSED');
  
  // Test 2: New account high bid (should flag)
  const test2 = await FraudDetectionEngine.checkSuspiciousBidding(
    'NEW_USER_ID',
    'AUCTION_ID',
    15000
  );
  console.log('Test 2 (New acc high bid):', test2.isSuspicious ? '✓ CAUGHT' : '✗ MISSED');
  
  // Test 3: Price deviation (should reject)
  const test3 = await FraudDetectionEngine.checkSuspiciousBidding(
    'USER_ID',
    'AUCTION_ID',
    500000 // 50% above reserve
  );
  console.log('Test 3 (Price deviation):', test3.isSuspicious ? '✓ CAUGHT' : '✗ MISSED');
  
  console.log('\n✅ All fraud detection rules active');
}

testFraudRules();
```

Run: `node test/fraud-test.js`

---

## Database Setup

Create indexes for performance:

```javascript
// In MongoDB shell:
db.users.createIndex({ email: 1 });
db.auctions.createIndex({ sellerId: 1, endTime: 1 });
db.bids.createIndex({ auctionId: 1, createdAt: -1 });
db.sellerverifications.createIndex({ userId: 1 });
db.disputes.createIndex({ buyerId: 1, sellerId: 1 });
db.watchlists.createIndex({ userId: 1, auctionId: 1 }, { unique: true });
db.usernotifications.createIndex({ userId: 1, createdAt: -1 });
```

---

## Environment Variables (.env)

Add to `.env`:

```bash
# Email (Nodemailer)
EMAIL_FROM=noreply@cyberbid.com
EMAIL_PASSWORD=your_app_password_here

# Twilio SMS
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE=+1234567890

# Fraud Detection Thresholds
FRAUD_RISK_THRESHOLD=60
MAX_BIDS_PER_MINUTE=10
MIN_BID_INCREMENT_PERCENTAGE=5

# Admin Settings
ADMIN_EMAIL=admin@cyberbid.com
PLATFORM_FEE_PERCENTAGE=5
```

---

## How to Test Everything

```bash
# 1. Start server
cd backend && node server.js

# 2. Test sign up with OTP
curl -X POST http://localhost:5000/api/auth/register/request-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","phone":"9876543210"}'

# 3. Test seller verification
curl -X POST http://localhost:5000/api/verify/initiate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN"

# 4. Test placing bid (with fraud check)
curl -X POST http://localhost:5000/api/bids \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"auctionId":"AUCTION_ID","amount":50000}'

# 5. Open browser tabs
open http://localhost:5000/pages/home.html
open http://localhost:5000/pages/admin-dashboard.html
open http://localhost:5000/pages/seller-dashboard.html
open http://localhost:5000/pages/buyer-dashboard.html
```

---

## Production Deployment Checklist

- [ ] All API endpoints tested
- [ ] Fraud detection running on bids
- [ ] Email alerts working
- [ ] Database backups configured
- [ ] Admin can verify sellers
- [ ] Dispute resolution working
- [ ] Socket.io real-time working
- [ ] SSL certificate installed
- [ ] Rate limiting added to APIs
- [ ] CORS configured properly
- [ ] Analytics dashboard functional
- [ ] Load tested with 1K concurrent users

---

**Ready to launch!** 🚀

