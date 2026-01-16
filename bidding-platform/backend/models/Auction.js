const mongoose = require('mongoose');

const AuctionSchema = new mongoose.Schema({
  product:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  seller:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  startTime:  { type: Date, required: true },
  endTime:    { type: Date, required: true },
  currentBid: { type: Number, default: 0 },
  bids:       [{ type: mongoose.Schema.Types.ObjectId, ref: 'Bid' }], // Track all bids
  status:     { 
    type: String, 
    enum: ['pending', 'active', 'closed', 'sold'], 
    default: 'pending' 
  },
  winner:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Set when closed
});

module.exports = mongoose.model('Auction', AuctionSchema);