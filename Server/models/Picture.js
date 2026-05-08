import mongoose from 'mongoose';

const pictureSchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true,
  },
  imageUrl: {
    type: String,
    required: true,
  },
  cloudinaryPublicId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    default: null,
  },
  description: {
    type: String,
    default: null,
  },
  type: {
    type: String,
    enum: ['gold', 'silver', 'other'],
    default: 'gold',
  },
  weight: {
    type: Number,
    default: null,
  },
  price: {
    type: Number,
    default: null,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

const Picture = mongoose.model('Picture', pictureSchema);
export default Picture;