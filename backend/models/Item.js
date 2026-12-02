import mongoose from 'mongoose';

export const units = ['kg', 'litre', 'packet', 'piece'];

const itemSchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true },
    unit: { type: String, enum: units, required: true },
    usualQuantity: { type: Number, required: true, min: 0.001 }
  },
  { timestamps: true }
);

export default mongoose.model('Item', itemSchema);
