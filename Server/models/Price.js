import mongoose from 'mongoose';

const priceSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['gold', 'silver'],
    required: true,
  },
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
    ref: 'SuperAdmin',
  },
}, {
  timestamps: true,
});

const Price = mongoose.model('Price', priceSchema);
export default Price;