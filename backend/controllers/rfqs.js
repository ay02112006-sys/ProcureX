import { randomBytes } from 'node:crypto';
import Item from '../models/Item.js';
import Rfq from '../models/Rfq.js';
import Supplier from '../models/Supplier.js';
import { defaultWeights, rankQuotes } from '../quoteScore.js';
import { fail, futureDate, number, objectId, phone, quantity, text } from './validation.js';

export function summary(rfq) {
  return {
    _id: rfq._id,
    title: rfq.title,
    token: rfq.token,
    deadline: rfq.deadline,
    createdAt: rfq.createdAt,
    lines: rfq.lines,
    quoteCount: rfq.quotes.length,
    order: rfq.order,
    status: rfq.order ? 'Ordered' : rfq.deadline <= new Date() ? 'Closed' : 'Open'
  };
}

export async function listRfqs(req, res) {
  const records = await Rfq.find({ buyer: req.buyer.id })
    .select('-quotes.lines -quotes.phone -quotes.name')
    .sort({ createdAt: -1 });
  res.json(records.map(summary));
}

export async function ownedRfq(buyer, id) {
  const rfq = await Rfq.findOne({ buyer, _id: objectId(id) });
  if (!rfq) fail(404, 'RFQ not found.');
  return rfq;
}

export function createRfqRecord(buyer, title, deadline, lines) {
  return Rfq.create({ buyer, title, deadline, lines, token: randomBytes(24).toString('hex') });
}

export async function createRfq(req, res) {
  const title = text(req.body.title, 'Request title', 100);
  const deadline = futureDate(req.body.deadline);
  const entries = req.body.lines;
  if (!Array.isArray(entries) || !entries.length || entries.length > 40)
    fail(400, 'Select between 1 and 40 items.');
  const ids = entries.map((entry) => objectId(entry?.itemId));
  if (new Set(ids).size !== ids.length) fail(400, 'Select each item only once.');
  const catalog = await Item.find({ buyer: req.buyer.id, _id: { $in: ids } });
  if (catalog.length !== ids.length) fail(400, 'One or more items are unavailable.');
  const lines = entries.map((entry) => {
    const item = catalog.find((row) => row.id === entry.itemId);
    if (!item) fail(400, 'Unknown item.');
    return {
      itemId: item.id,
      name: item.name,
      unit: item.unit,
      quantity: quantity(entry.quantity)
    };
  });
  res.status(201).json(summary(await createRfqRecord(req.buyer.id, title, deadline, lines)));
}

export async function reorder(req, res) {
  const source = await ownedRfq(req.buyer.id, req.params.id);
  const deadline =
    req.body.deadline === undefined
      ? new Date(Date.now() + 3 * 86400000)
      : futureDate(req.body.deadline);
  const title =
    req.body.title === undefined
      ? 'Repeat purchase request'
      : text(req.body.title, 'Request title', 100);
  // Purane snapshot se lines copy hoti hain, isliye catalog edit ho jaane par bhi reorder chalega.
  const rfq = await createRfqRecord(
    req.buyer.id,
    title,
    deadline,
    source.lines.map((line) => line.toObject())
  );
  res.status(201).json(summary(rfq));
}

export async function compare(req, res) {
  const rfq = await ownedRfq(req.buyer.id, req.params.id);
  const weights = {};
  for (const key of Object.keys(defaultWeights)) {
    weights[key] = number(req.query[key] ?? defaultWeights[key], key + ' weight', 0, 100);
  }
  if (!Object.values(weights).some(Boolean))
    fail(400, 'Give at least one factor a positive weight.');
  const directory = await Supplier.find({
    buyer: req.buyer.id,
    phone: { $in: rfq.quotes.map((q) => q.phone) }
  });
  const quotes = rfq.quotes.map((quote) => ({
    ...quote.toObject(),
    rating: directory.find((s) => s.phone === quote.phone)?.rating ?? null
  }));
  res.json({ ...summary(rfq), quotes: rankQuotes(quotes, weights) });
}

async function publicRfq(token) {
  if (!/^[a-f0-9]{48}$/.test(token)) fail(404, 'This request link is invalid.');
  const rfq = await Rfq.findOne({ token });
  if (!rfq) fail(404, 'This request link is invalid.');
  return rfq;
}

export async function publicDetail(req, res) {
  const rfq = await publicRfq(req.params.token);
  res.json({
    title: rfq.title,
    deadline: rfq.deadline,
    lines: rfq.lines,
    closed: Boolean(rfq.order) || rfq.deadline <= new Date()
  });
}

export function priceLines(rfqLines, input) {
  if (!Array.isArray(input) || input.length !== rfqLines.length)
    fail(400, 'Enter one price for every requested item.');
  return rfqLines.map((line) => {
    const entry = input.find((row) => row?.itemId === String(line.itemId));
    if (!entry) fail(400, 'A requested item is missing from your quotation.');
    const unitPaise = Math.round(number(entry.unitPrice, 'Unit price', 0.01, 100000, 2) * 100);
    // Paise mein hisaab hota hai. Har line ko round karke phir total jodte hain.
    const linePaise = Math.round((unitPaise * Math.round(line.quantity * 1000)) / 1000);
    return { itemId: line.itemId, unitPaise, linePaise };
  });
}

export async function submitQuote(req, res) {
  const rfq = await publicRfq(req.params.token);
  if (rfq.order || rfq.deadline <= new Date()) fail(410, 'This request is closed.');
  const name = text(req.body.name, 'Supplier name');
  const normalizedPhone = phone(req.body.phone);
  const deliveryDays = number(req.body.deliveryDays, 'Delivery days', 1, 365);
  const lines = priceLines(rfq.lines, req.body.lines);
  const totalPaise = lines.reduce((sum, line) => sum + line.linePaise, 0);
  const quote = { name, phone: normalizedPhone, deliveryDays, lines, totalPaise };

  // Phone, deadline aur order ko isi write mein check karo. Do simultaneous quotes duplicate nahi banenge.
  const result = await Rfq.updateOne(
    {
      _id: rfq._id,
      order: null,
      'quotes.phone': { $ne: normalizedPhone },
      $expr: { $gt: ['$deadline', '$$NOW'] }
    },
    { $push: { quotes: quote } }
  );
  if (!result.modifiedCount) {
    const current = await publicRfq(req.params.token);
    if (current.order || current.deadline <= new Date()) fail(410, 'This request is closed.');
    fail(409, 'A quotation has already been submitted with this phone number.');
  }
  res.status(201).json({ totalPaise, message: 'Quotation received.' });
}
