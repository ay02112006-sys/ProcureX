import mongoose from 'mongoose';

const id = mongoose.Schema.Types.ObjectId;
const rfqLine = new mongoose.Schema(
  {
    itemId: { type: id, required: true },
    name: String,
    unit: String,
    quantity: Number
  },
  { _id: false }
);

const quotedLine = new mongoose.Schema(
  {
    itemId: id,
    unitPaise: Number,
    linePaise: Number
  },
  { _id: false }
);

const quote = new mongoose.Schema({
  name: String,
  phone: String,
  deliveryDays: Number,
  lines: [quotedLine],
  totalPaise: Number,
  submittedAt: { type: Date, default: Date.now }
});

const order = new mongoose.Schema(
  {
    quoteId: { type: id, required: true },
    status: { type: String, enum: ['Sent', 'Accepted', 'Delivered'], default: 'Sent' },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

// Ek RFQ mein quotes aur ek hi PO rakhne se ek saath aayi requests bhi safely handle hoti hain.
const rfqSchema = new mongoose.Schema(
  {
    buyer: { type: id, required: true, index: true },
    title: { type: String, required: true },
    token: { type: String, required: true, unique: true },
    deadline: { type: Date, required: true },
    lines: [rfqLine],
    quotes: [quote],
    order: { type: order, default: null }
  },
  { timestamps: true }
);

export default mongoose.model('Rfq', rfqSchema);
