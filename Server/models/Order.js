// ============================================================
// models/Order.js
// ============================================================
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    orderType: { type: String, enum: ["buy", "sell"], required: true }, // Customer buying or selling
    metalType: { type: String, enum: ["gold", "silver"], required: true },
    carat: { type: String, enum: ["24k", "23.85k"], default: "24k" }, // For gold
    quantity: { type: Number, required: true, min: 0.001 }, // In tolas or grams
    unit: { type: String, enum: ["tola", "gram"], required: true },
    quantityInTola: { type: Number, required: true }, // Always stored as tola
    quantityInGram: { type: Number, required: true }, // Always stored as gram

    // Pricing snapshot at time of order
    marketPriceUSD: { type: Number, required: true },
    dollarRatePKR: { type: Number, required: true },
    basePricePerTolaPKR: { type: Number, required: true }, // Market price/tola
    adminDiffPKR: { type: Number, default: 0 }, // Admin's diff applied
    finalPricePerTolaPKR: { type: Number, required: true }, // Price shown to customer
    totalAmount: { type: Number, required: true }, // Total PKR

    // Payment
    paymentMethod: {
      type: String,
      enum: ["cash", "bank", "online"],
      default: "cash",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    paymentTime: { type: Date, default: null },

    // If payment is late, price is recalculated
    priceLocked: { type: Boolean, default: false },
    lockedAt: { type: Date, default: null },
    finalizedAmount: { type: Number, default: null }, // Actual final amount after price lock/recalc

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "completed", "cancelled"],
      default: "pending",
    },

    notes: { type: String, default: null },
    rejectionReason: { type: String, default: null },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
    approvedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },

    // Receipt data (generated after approval)
    receiptNumber: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

// Auto-generate receipt number on completion
orderSchema.pre("save", function (next) {
  if (
    this.isModified("status") &&
    this.status === "completed" &&
    !this.receiptNumber
  ) {
    this.receiptNumber = `GC-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    this.completedAt = new Date();
  }
  next();
});

const Order = mongoose.model("Order", orderSchema);
export default Order;
