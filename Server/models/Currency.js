import mongoose from 'mongoose';

const currencySchema = new mongoose.Schema({
  currency: {
    type: String,
    enum: ['USD', 'SAR', 'AED'], // Dollar, Riyal, Dirham
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  rateToPKR: {
    type: Number,
    required: true,
  },
  difference: {
    type: Number,
    default: 0,
  },
  adjustedRate: {
    type: Number,
    required: true,
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SuperAdmin',
  },
}, {
  timestamps: true,
});

const Currency = mongoose.model('Currency', currencySchema);
export default Currency;