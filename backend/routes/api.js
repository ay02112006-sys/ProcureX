import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireBuyer } from '../middleware/auth.js';
import { signup, login, logout, me } from '../controllers/auth.js';
import { suppliers, items } from '../controllers/catalog.js';
import {
  listRfqs,
  createRfq,
  compare,
  reorder,
  publicDetail,
  submitQuote
} from '../controllers/rfqs.js';
import { listOrders, createOrder, updateStatus, rateSupplier, pdf } from '../controllers/orders.js';
import { priceHistory } from '../controllers/history.js';

function limiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again in 15 minutes.' }
  });
}

const router = Router();
const authLimit = limiter(25);
router.post('/auth/signup', authLimit, signup);
router.post('/auth/login', authLimit, login);
router.get('/public/:token', publicDetail);
router.post('/public/:token/quotes', limiter(60), submitQuote);

router.use(requireBuyer);
router.get('/auth/me', me);
router.post('/auth/logout', logout);
for (const [path, actions] of [
  ['/suppliers', suppliers],
  ['/items', items]
]) {
  router.get(path, actions.list);
  router.post(path, actions.create);
  router.put(path + '/:id', actions.edit);
  router.delete(path + '/:id', actions.remove);
}
router.get('/rfqs', listRfqs);
router.post('/rfqs', createRfq);
router.get('/rfqs/:id', compare);
router.post('/rfqs/:id/reorder', reorder);
router.post('/rfqs/:id/order', createOrder);
router.get('/orders', listOrders);
router.patch('/orders/:id/status', updateStatus);
router.put('/orders/:id/rating', rateSupplier);
router.get('/orders/:id/pdf', pdf);
router.get('/price-history', priceHistory);
export default router;
