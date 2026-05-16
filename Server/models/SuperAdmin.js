// ============================================================
// models/SuperAdmin.js
// ============================================================
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const superAdminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  profilePicture: { type: String, default: null },
  cloudinaryPublicId: { type: String, default: null },
  isActive: { type: Boolean, default: true },
  
  // Super admin's own price adjustments (shown on home page as SA shop)
  diff_24k: { type: Number, default: 0 },        // PKR added/subtracted per tola for 24K (SELL)
  diff_2385k: { type: Number, default: 0 },      // PKR added/subtracted per tola for 23.85K (SELL)
  
  // ── ADD THESE TWO FIELDS BELOW ──────────────────────────────────────────
  buy_diff_24k: { type: Number, default: 0 },    // PKR added/subtracted per tola for 24K (BUY)
  buy_diff_2385k: { type: Number, default: 0 },  // PKR added/subtracted per tola for 23.85K (BUY)
  // ────────────────────────────────────────────────────────────────────────
  
  // Super admin's currency adjustments
  currencyDiff: {
    USD: { type: Number, default: 0 },
    SAR: { type: Number, default: 0 },
    AED: { type: Number, default: 0 },
  },
  shopName: { type: String, default: 'GoldChain HQ' },
  phoneNumber: { type: String, default: null },
  address: { type: String, default: null },
  
  // Password reset
  resetPasswordToken:   { type: String, default: undefined },
  resetPasswordExpires: { type: Date,   default: undefined },
}, { timestamps: true });

superAdminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

superAdminSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

const SuperAdmin = mongoose.model('SuperAdmin', superAdminSchema);
export default SuperAdmin;