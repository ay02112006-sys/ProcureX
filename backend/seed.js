import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { connectDatabase } from './config/db.js';
import Buyer from './models/Buyer.js';
import Supplier from './models/Supplier.js';
import Item from './models/Item.js';
import Rfq from './models/Rfq.js';
import { createRfqRecord, priceLines } from './controllers/rfqs.js';
import { password } from './controllers/validation.js';

async function seed() {
  await connectDatabase(process.env.MONGODB_URI);
  const email = 'demo@procurex.example';
  if (await Buyer.exists({ email })) {
    console.log('Demo buyer already exists. Existing records were kept.');
    return;
  }
  const secret = password(process.env.DEMO_PASSWORD || randomBytes(12).toString('base64url'), true);
  const buyer = await Buyer.create({
    name: 'Campus Kitchen',
    email,
    passwordHash: await bcrypt.hash(secret, 12)
  });
  try {
    const contacts = [
      ['Annapurna Traders', '+919000000101', 4],
      ['Mandi Fresh Supply', '+919000000102', 5],
      ['Sharma Provisions', '+919000000103', null]
    ];
    const suppliers = await Supplier.insertMany(
      contacts.map(([name, phone, rating], i) => ({
        buyer: buyer.id,
        name,
        phone,
        rating,
        email: 'supplier' + (i + 1) + '@example.com'
      }))
    );
    const products = [
      ['Sona masoori rice', 'kg', 50],
      ['Toor dal', 'kg', 12],
      ['Sunflower oil', 'litre', 10],
      ['Wheat flour', 'kg', 25],
      ['Tea leaves', 'packet', 8],
      ['Milk', 'litre', 20]
    ];
    const items = await Item.insertMany(
      products.map(([name, unit, usualQuantity]) => ({
        buyer: buyer.id,
        name,
        unit,
        usualQuantity
      }))
    );
    const day = 86400000;
    const now = Date.now();
    const requests = [
      {
        title: 'Monthly pantry restock',
        age: 18,
        products: [0, 1, 2],
        base: [48, 121, 132],
        status: 'Delivered'
      },
      {
        title: 'Breakfast service supplies',
        age: 9,
        products: [3, 4, 5],
        base: [36, 95, 54],
        status: 'Accepted'
      },
      { title: 'Pantry price check', age: 5, products: [0, 1, 2], base: [49, 119, 135] },
      { title: 'Weekly kitchen staples', age: 1, products: [0, 1, 2], base: [50, 118, 136] },
      { title: 'Canteen tea counter', age: 0, products: [4, 5], base: [94, 55] }
    ];
    for (const data of requests) {
      const created = new Date(now - data.age * day);
      const lines = data.products.map((i) => ({
        itemId: items[i]._id,
        name: items[i].name,
        unit: items[i].unit,
        quantity: items[i].usualQuantity
      }));
      const rfq = await createRfqRecord(buyer.id, data.title, new Date(+created + 3 * day), lines);
      if (data.age > 0) {
        suppliers.forEach((supplier, i) => {
          const prices = priceLines(
            lines,
            lines.map((line, j) => ({
              itemId: String(line.itemId),
              unitPrice: data.base[j] + i * 1.5
            }))
          );
          rfq.quotes.push({
            name: supplier.name,
            phone: supplier.phone,
            deliveryDays: [3, 1, 2][i],
            lines: prices,
            totalPaise: prices.reduce((sum, p) => sum + p.linePaise, 0),
            submittedAt: new Date(+created + (i + 1) * 3600000)
          });
        });
      }
      if (data.status)
        rfq.order = {
          quoteId: rfq.quotes[0]._id,
          status: data.status,
          createdAt: new Date(+created + day)
        };
      await rfq.save();
      await Rfq.collection.updateOne({ _id: rfq._id }, { $set: { createdAt: created } });
    }
    console.log('Demo buyer: ' + email);
    console.log(
      process.env.DEMO_PASSWORD
        ? 'Use the DEMO_PASSWORD you configured.'
        : 'Generated demo password: ' + secret
    );
  } catch (error) {
    await Promise.all([Supplier, Item, Rfq].map((Model) => Model.deleteMany({ buyer: buyer.id })));
    await Buyer.deleteOne({ _id: buyer.id });
    throw error;
  }
}

try {
  await seed();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
