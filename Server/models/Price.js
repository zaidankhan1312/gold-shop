// models/Price.js
import mongoose from 'mongoose';

const priceSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['gold', 'silver'],
    required: true,
  },

  // ── Shared fields ──────────────────────────────
  originalPriceUSD:    { type: Number, required: true },
  dollarRatePKR:       { type: Number, required: true },
  basePricePerTolaPKR: { type: Number, required: true },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SuperAdmin',
  },

  // ── Gold-only fields ───────────────────────────
  diff_24k:            { type: Number, default: 0 },
  diff_2385k:          { type: Number, default: 0 },
  adjustedPrice_24k:   { type: Number },   // NOT required — absent on silver records
  adjustedPrice_2385k: { type: Number },   // NOT required — absent on silver records

  // ── Silver-only fields ─────────────────────────
  diff_silver:          { type: Number, default: 0 },
  adjustedPrice_silver: { type: Number },  // NOT required — absent on gold records

}, { timestamps: true });

const Price = mongoose.model('Price', priceSchema);
export default Price;