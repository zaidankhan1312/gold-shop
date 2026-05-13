// ============================================================
// models/Admin.js
// ============================================================
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  shopName: { type: String, required: true, trim: true },
  shopLogo: { type: String, default: null },           // Cloudinary URL
  shopLogoPublicId: { type: String, default: null },   // Cloudinary public ID
  phoneNumber: { type: String, default: null },
  whatsappNumber: { type: String, default: null },
  address: { type: String, default: null },
  city: { type: String, default: null },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'SuperAdmin', required: true },

  // Separate price differences for 24K and 23.85K gold
  diff_24k: { type: Number, default: 0 },        // PKR difference per tola
  diff_2385k: { type: Number, default: 0 },      // PKR difference per tola

  // Silver price difference
  diff_silver: { type: Number, default: 0 },

  // Currency adjustments (admin can also set their own)
  currencyDiff: {
    USD: { type: Number, default: 0 },
    SAR: { type: Number, default: 0 },
    AED: { type: Number, default: 0 },
  },

  // Analytics counters (updated via transactions)
  totalSales: { type: Number, default: 0 },       // Total PKR sold
  totalPurchases: { type: Number, default: 0 },   // Total PKR purchased
  salesCount: { type: Number, default: 0 },
  purchasesCount: { type: Number, default: 0 },
  
   // Password reset
  resetPasswordToken:   { type: String, default: undefined },
  resetPasswordExpires: { type: Date,   default: undefined },
}, { timestamps: true });

adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

adminSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

const Admin = mongoose.model('Admin', adminSchema);
export default Admin;