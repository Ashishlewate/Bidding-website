const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  seller:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  title:         { type: String, required: true },
  description:   { type: String },
  category:      { type: String },
  startingPrice: { type: Number, required: true },
  images:        [{ type: String }], // Array of image URLs
  createdAt:     { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', ProductSchema);