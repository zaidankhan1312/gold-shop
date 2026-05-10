// models/GoldPrice.js
import mongoose from 'mongoose';

const goldPriceSchema = new mongoose.Schema({
  originalPriceUSD: {
    type: Number,
    required: true,
  },
  dollarRate: {
    type: Number,
    required: true,
  },
  pricePerTolaPKR: {
    type: Number,
    required: true,
  },
  adjustedPricePKR: {
    type: Number,
    required: true,
  },
  difference: {
    type: Number,
    default: 0,
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

const GoldPrice = mongoose.model('GoldPrice', goldPriceSchema);
export default GoldPrice;