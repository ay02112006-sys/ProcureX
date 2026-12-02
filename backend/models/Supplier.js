import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    rating: { type: Number, min: 1, max: 5, default: null }
  },
  { timestamps: true }
);

supplierSchema.index({ buyer: 1, phone: 1 }, { unique: true });
export default mongoose.model('Supplier', supplierSchema);
