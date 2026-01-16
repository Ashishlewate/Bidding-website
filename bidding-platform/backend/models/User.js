const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['user', 'seller', 'admin'], default: 'user' },
  
  // --- NEW FIELDS START ---
  rating:          { type: Number, default: 0 }, 
  reputationScore: { type: Number, default: 0 }, 
  totalRatings:    { type: Number, default: 0 },
  // --- NEW FIELDS END ---

  // --- OTP & VERIFICATION FIELDS ---
  phone:           { type: String, default: null },
  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },
  
  // OTP for Registration
  registrationOTP: { type: String, default: null },
  registrationOTPTimestamp: { type: Date, default: null },
  
  // OTP for Password Reset
  resetOTP: { type: String, default: null },
  resetOTPTimestamp: { type: Date, default: null },
  resetEmail: { type: String, default: null },
  resetPhone: { type: String, default: null },

  createdAt:{ type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);