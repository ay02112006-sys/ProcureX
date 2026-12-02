import jwt from 'jsonwebtoken';
import Buyer from '../models/Buyer.js';
import { fail } from '../controllers/validation.js';

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api'
};

export async function requireBuyer(req, res, next) {
  const entry = (req.headers.cookie || '')
    .split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith('px_session='));
  let payload;
  try {
    payload = jwt.verify(entry?.slice('px_session='.length) || '', process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });
  } catch {
    fail(401, 'Please log in to continue.');
  }
  const buyer = await Buyer.findById(payload.sub);
  if (!buyer || buyer.sessionVersion !== payload.version)
    fail(401, 'Your session has ended. Please log in.');
  req.buyer = buyer;
  next();
}
