import mongoose from 'mongoose';

const buyerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    sessionVersion: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model('Buyer', buyerSchema);
