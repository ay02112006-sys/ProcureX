import mongoose from 'mongoose';
import Buyer from '../models/Buyer.js';
import Supplier from '../models/Supplier.js';
import Item from '../models/Item.js';
import Rfq from '../models/Rfq.js';

export async function connectDatabase(uri, options = {}) {
  if (!uri) throw new Error('Set MONGODB_URI in backend/.env.');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, ...options });
  await Promise.all([Buyer.init(), Supplier.init(), Item.init(), Rfq.init()]);
}
