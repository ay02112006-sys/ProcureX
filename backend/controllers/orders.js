import Rfq from '../models/Rfq.js';
import Supplier from '../models/Supplier.js';
import { ownedRfq } from './rfqs.js';
import { fail, number, objectId } from './validation.js';
import { sendPoPdf } from '../poPdf.js';

export async function createOrder(req, res) {
  const rfq = await ownedRfq(req.buyer.id, req.params.id);
  const quoteId = objectId(req.body.quoteId);
  if (!rfq.quotes.id(quoteId)) fail(400, 'Choose a quotation from this request.');
  const order = { quoteId, status: 'Sent', createdAt: new Date() };
  const result = await Rfq.updateOne(
    { _id: rfq._id, buyer: req.buyer.id, order: null },
    { $set: { order } }
  );
  if (!result.modifiedCount) fail(409, 'A purchase order already exists for this request.');
  res.status(201).json(order);
}

export async function listOrders(req, res) {
  const rfqs = await Rfq.find({ buyer: req.buyer.id, order: { $ne: null } }).sort({
    'order.createdAt': -1
  });
  const directory = await Supplier.find({ buyer: req.buyer.id });
  res.json(
    rfqs.map((rfq) => {
      const quote = rfq.quotes.id(rfq.order.quoteId);
      return {
        rfqId: rfq.id,
        title: rfq.title,
        ...rfq.order.toObject(),
        name: quote.name,
        phone: quote.phone,
        totalPaise: quote.totalPaise,
        deliveryDays: quote.deliveryDays,
        rating: directory.find((s) => s.phone === quote.phone)?.rating ?? null
      };
    })
  );
}

async function ownedOrder(req) {
  const rfq = await ownedRfq(req.buyer.id, req.params.id);
  if (!rfq.order) fail(404, 'Purchase order not found.');
  return rfq;
}

export async function updateStatus(req, res) {
  const rfq = await ownedOrder(req);
  const nextStatus = { Sent: 'Accepted', Accepted: 'Delivered' }[rfq.order.status];
  if (!nextStatus || req.body.status !== nextStatus)
    fail(400, 'Move the order from Sent to Accepted, then to Delivered.');
  const result = await Rfq.updateOne(
    { _id: rfq._id, buyer: req.buyer.id, 'order.status': rfq.order.status },
    { $set: { 'order.status': nextStatus } }
  );
  if (!result.modifiedCount) fail(409, 'The order has changed. Refresh and try again.');
  res.json({ status: nextStatus });
}

export async function rateSupplier(req, res) {
  const rfq = await ownedOrder(req);
  if (rfq.order.status !== 'Delivered')
    fail(400, 'Mark this order as delivered before rating the supplier.');
  const rating = number(req.body.rating, 'Rating', 1, 5);
  const quote = rfq.quotes.id(rfq.order.quoteId);
  // Guest supplier ko rate karte waqt uska contact buyer ki directory mein save ho jata hai.
  await Supplier.updateOne(
    { buyer: req.buyer.id, phone: quote.phone },
    {
      $set: { rating },
      $setOnInsert: { name: quote.name, email: '' }
    },
    { upsert: true, runValidators: true }
  );
  res.json({ rating });
}

export async function pdf(req, res) {
  const rfq = await ownedOrder(req);
  sendPoPdf(res, req.buyer.name, rfq, rfq.quotes.id(rfq.order.quoteId));
}
