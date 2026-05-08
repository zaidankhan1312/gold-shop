import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true,
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true,
  },
  items: [{
    type: {
      type: String,
      enum: ['gold', 'silver'],
      required: true,
    },
    weight: {
      type: Number,
      required: true,
    },
    pricePerTola: {
      type: Number,
      required: true,
    },
    totalPrice: {
      type: Number,
      required: true,
    },
  }],
  totalAmount: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending',
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'bank', 'online'],
    default: 'cash',
  },
  notes: {
    type: String,
    default: null,
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
  },
  approvedAt: {
    type: Date,
  },
  orderType: {
  type: String,
  enum: ['buy', 'sell'],
  default: 'buy',
},
}, {
  timestamps: true,
});

const Order = mongoose.model('Order', orderSchema);
export default Order;