import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { createApp } from './server.js';
import { connectDatabase } from './config/db.js';
import { rankQuotes } from './quoteScore.js';
import Rfq from './models/Rfq.js';
import Buyer from './models/Buyer.js';

test('scoring handles equal criteria, neutral ratings and independent weights', () => {
  const quotes = [
    { name: 'A', totalPaise: 5000, deliveryDays: 3, rating: null },
    { name: 'B', totalPaise: 5500, deliveryDays: 1, rating: 5 }
  ];
  assert.equal(rankQuotes(quotes, { price: 100, delivery: 0, rating: 0 })[0].name, 'A');
  assert.equal(rankQuotes(quotes, { price: 0, delivery: 100, rating: 0 })[0].name, 'B');
  assert.equal(rankQuotes(quotes, { price: 0, delivery: 0, rating: 100 })[0].name, 'B');
  assert.equal(rankQuotes([quotes[0]])[0].score, 100);
  assert.equal(rankQuotes([quotes[0], { ...quotes[0], rating: 3 }])[1].score, 100);
  assert.throws(() => rankQuotes(quotes, { price: 0, delivery: 0, rating: 0 }));
});

test('buyer and public supplier workflow on a real MongoDB database', async (t) => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const dbName = 'procurex_test_' + randomBytes(10).toString('hex');
  const mongo = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
  let server;
  t.after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await connectDatabase(mongo, { dbName });
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api';

  async function request(method, route, body, cookie = '') {
    const response = await fetch(base + route, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : await response.text();
    return {
      status: response.status,
      data,
      cookie: response.headers.get('set-cookie')?.split(';')[0],
      type
    };
  }
  async function ok(method, route, body, cookie, status = 200) {
    const result = await request(method, route, body, cookie);
    assert.equal(result.status, status, JSON.stringify(result.data));
    return result.data;
  }
  const buyer = { name: 'Kitchen One', email: 'test@example.com', password: 'local-test-buyer' };
  let session, stranger, supplier, rice, milk, rfq, publicUrl, quotes, history;

  await t.test('signup, password hash, login, authentication and cross-origin writes', async () => {
    await ok('GET', '/items', undefined, '', 401);
    await ok('GET', '/items', undefined, 'px_session=invalid', 401);
    await ok('POST', '/auth/signup', { ...buyer, password: 'short' }, '', 400);
    await ok('POST', '/auth/signup', buyer, '', 201);
    await ok('POST', '/auth/signup', buyer, '', 409);
    const stored = await Buyer.findOne({ email: buyer.email }).select('+passwordHash');
    assert.notEqual(stored.passwordHash, buyer.password);
    assert.equal(await bcrypt.compare(buyer.password, stored.passwordHash), true);
    await ok('POST', '/auth/login', { ...buyer, password: 'incorrect' }, '', 401);
    session = (await request('POST', '/auth/login', buyer)).cookie;
    assert.equal((await ok('GET', '/auth/me', undefined, session)).email, buyer.email);
    const other = { ...buyer, email: 'other@example.com' };
    await ok('POST', '/auth/signup', other, '', 201);
    stranger = (await request('POST', '/auth/login', other)).cookie;
    const blocked = await fetch(base + '/auth/logout', {
      method: 'POST',
      headers: { Cookie: session, Origin: 'https://other.example' }
    });
    assert.equal(blocked.status, 403);
  });

  await t.test('create and edit supplier and regular items', async () => {
    const contact = { name: 'Mandi', phone: '98765 43210', email: 'a@example.com', rating: 5 };
    supplier = await ok('POST', '/suppliers', contact, session, 201);
    assert.equal(supplier.phone, '+919876543210');
    await ok('POST', '/suppliers', { ...contact, phone: '+91 98765-43210' }, session, 409);
    await ok('PUT', '/suppliers/' + supplier._id, { ...contact, rating: 6 }, session, 400);
    await ok('PUT', '/suppliers/' + supplier._id, { ...contact, name: 'Mandi Fresh' }, session);
    rice = await ok(
      'POST',
      '/items',
      { name: 'Rice', unit: 'kg', usualQuantity: 2.5 },
      session,
      201
    );
    milk = await ok(
      'POST',
      '/items',
      { name: 'Milk', unit: 'litre', usualQuantity: 5 },
      session,
      201
    );
    await ok('POST', '/items', { name: 'Rice', unit: 'kg', usualQuantity: -2 }, session, 400);
  });

  await t.test('RFQ and safe public link', async () => {
    const data = {
      title: 'Mess supplies',
      deadline: new Date(Date.now() + 86400000),
      lines: [
        { itemId: rice._id, quantity: 2.5 },
        { itemId: milk._id, quantity: 5 }
      ]
    };
    await ok('POST', '/rfqs', { ...data, lines: [] }, session, 400);
    await ok('POST', '/rfqs', { ...data, deadline: '2020-01-01' }, session, 400);
    await ok('POST', '/rfqs', data, stranger, 400);
    rfq = await ok('POST', '/rfqs', data, session, 201);
    assert.match(rfq.token, /^[0-9a-f]{48}$/);
    publicUrl = '/public/' + rfq.token;
    const form = await ok('GET', publicUrl);
    assert.deepEqual(Object.keys(form).sort(), ['closed', 'deadline', 'lines', 'title']);
    await ok('GET', '/public/unknown', undefined, '', 404);
  });

  const offer = { name: 'Mandi Fresh', phone: '9876543210', deliveryDays: 3, totalPaise: 1 };
  await t.test('server pricing, invalid lines and simultaneous duplicate submissions', async () => {
    offer.lines = [
      { itemId: rice._id, unitPrice: 25.35 },
      { itemId: milk._id, unitPrice: 42 }
    ];
    await ok('POST', publicUrl + '/quotes', { ...offer, deliveryDays: 0 }, '', 400);
    await ok(
      'POST',
      publicUrl + '/quotes',
      { ...offer, lines: [offer.lines[0], offer.lines[0]] },
      '',
      400
    );
    await ok(
      'POST',
      publicUrl + '/quotes',
      { ...offer, lines: [{ ...offer.lines[0], unitPrice: -1 }, offer.lines[1]] },
      '',
      400
    );
    const results = await Promise.all(
      [offer.phone, '+91 98765-43210'].map((phone) =>
        request('POST', publicUrl + '/quotes', { ...offer, phone })
      )
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal(results.find((r) => r.status === 201).data.totalPaise, 27338);
    await ok(
      'POST',
      publicUrl + '/quotes',
      {
        ...offer,
        name: 'Guest',
        phone: '9876543211',
        deliveryDays: 1,
        lines: [{ itemId: rice._id, unitPrice: 31 }, offer.lines[1]]
      },
      '',
      201
    );
  });

  await t.test('compare weights, neutral rating, ties and invalid weights', async () => {
    const path = '/rfqs/' + rfq._id;
    quotes = (await ok('GET', path + '?price=100&delivery=0&rating=0', undefined, session)).quotes;
    assert.equal(quotes[0].name, 'Mandi Fresh');
    assert.equal(quotes[1].rating, null);
    const fast = await ok('GET', path + '?price=0&delivery=100&rating=0', undefined, session);
    assert.equal(fast.quotes[0].name, 'Guest');
    await ok('GET', path + '?price=0&delivery=0&rating=0', undefined, session, 400);
  });

  await t.test('one purchase order, PDF, delivery and supplier rating', async () => {
    const results = await Promise.all(
      quotes.map((q) => request('POST', '/rfqs/' + rfq._id + '/order', { quoteId: q._id }, session))
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
    assert.equal((await ok('GET', publicUrl)).closed, true);
    await ok('POST', publicUrl + '/quotes', offer, '', 410);
    const path = '/orders/' + rfq._id;
    const pdf = await request('GET', path + '/pdf', undefined, session);
    assert.equal(pdf.type, 'application/pdf');
    assert.match(pdf.data, /^%PDF-/);
    await ok('PUT', path + '/rating', { rating: 4 }, session, 400);
    await ok('PATCH', path + '/status', { status: 'Delivered' }, session, 400);
    await ok('PATCH', path + '/status', { status: 'Accepted' }, session);
    await ok('PATCH', path + '/status', { status: 'Delivered' }, session);
    await ok('PUT', path + '/rating', { rating: 4 }, session);
    const list = await ok('GET', '/orders', undefined, session);
    assert.equal(list[0].rating, 4);
    assert.equal(list[0].status, 'Delivered');
  });

  await t.test('buyer data isolation, including order actions and history', async () => {
    for (const path of ['/rfqs', '/items', '/suppliers', '/orders', '/price-history']) {
      assert.deepEqual(await ok('GET', path, undefined, stranger), []);
    }
    for (const [method, path, body] of [
      ['GET', '/rfqs/' + rfq._id],
      ['POST', '/rfqs/' + rfq._id + '/reorder', {}],
      ['POST', '/rfqs/' + rfq._id + '/order', { quoteId: quotes[0]._id }],
      ['GET', '/orders/' + rfq._id + '/pdf'],
      ['PUT', '/orders/' + rfq._id + '/rating', { rating: 1 }],
      ['PATCH', '/orders/' + rfq._id + '/status', { status: 'Accepted' }],
      ['DELETE', '/suppliers/' + supplier._id],
      ['DELETE', '/items/' + rice._id]
    ])
      await ok(method, path, body, stranger, 404);
  });

  await t.test(
    'history separates units and reorder keeps historical quantities after catalog changes',
    async () => {
      await ok(
        'PUT',
        '/items/' + rice._id,
        { name: 'Rice', unit: 'packet', usualQuantity: 1 },
        session
      );
      const other = await ok(
        'POST',
        '/rfqs',
        {
          title: 'Rice packets',
          deadline: new Date(Date.now() + 86400000),
          lines: [{ itemId: rice._id, quantity: 1 }]
        },
        session,
        201
      );
      await ok(
        'POST',
        '/public/' + other.token + '/quotes',
        { ...offer, lines: [offer.lines[0]] },
        '',
        201
      );
      await ok('DELETE', '/items/' + rice._id, undefined, session, 204);
      history = await ok('GET', '/price-history', undefined, session);
      assert.equal(history.find((g) => g.key === rice._id + '/kg').rows.length, 2);
      assert.equal(history.find((g) => g.key === rice._id + '/packet').rows.length, 1);
      const repeat = await ok('POST', '/rfqs/' + rfq._id + '/reorder', {}, session, 201);
      assert.deepEqual(repeat.lines, rfq.lines);
      assert.notEqual(repeat.token, rfq.token);
      assert.equal(repeat.order, null);
      assert.equal(repeat.quoteCount, 0);
      assert.ok(new Date(repeat.deadline) > new Date());
      await Rfq.updateOne({ _id: repeat._id }, { deadline: new Date(Date.now() - 1000) });
      assert.equal((await ok('GET', '/public/' + repeat.token)).closed, true);
      await ok('POST', '/public/' + repeat.token + '/quotes', offer, '', 410);
      await ok('DELETE', '/suppliers/' + supplier._id, undefined, session, 204);
    }
  );

  await t.test(
    'logout revokes the JWT and both public and authentication limits respond',
    async () => {
      await ok('POST', '/auth/logout', {}, session, 204);
      await ok('GET', '/auth/me', undefined, session, 401);
      let auth, publicPost;
      for (let i = 0; i < 26; i++) auth = await request('POST', '/auth/login', {});
      for (let i = 0; i < 61; i++) publicPost = await request('POST', '/public/missing/quotes', {});
      assert.equal(auth.status, 429);
      assert.equal(publicPost.status, 429);
    }
  );
});
