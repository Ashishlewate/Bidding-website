const mongoose = require('mongoose');

const BidSchema = new mongoose.Schema({
  auction: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
  bidder:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  amount:  { type: Number, required: true },
  time:    { type: Date, default: Date.now }
});

module.exports = mongoose.model('Bid', BidSchema);