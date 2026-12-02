import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Buyer from '../models/Buyer.js';
import { cookieOptions } from '../middleware/auth.js';
import { email, fail, password, text } from './validation.js';

function profile(buyer) {
  return { id: buyer.id, name: buyer.name, email: buyer.email };
}

export async function signup(req, res) {
  const name = text(req.body.name, 'Buyer name');
  const address = email(req.body.email);
  const secret = password(req.body.password, true);
  if (await Buyer.exists({ email: address })) fail(409, 'This email is already registered.');
  const buyer = await Buyer.create({
    name,
    email: address,
    passwordHash: await bcrypt.hash(secret, 12)
  });
  res.status(201).json(profile(buyer));
}

export async function login(req, res) {
  const address = email(req.body.email);
  const secret = password(req.body.password);
  const buyer = await Buyer.findOne({ email: address }).select('+passwordHash');
  if (!buyer || !(await bcrypt.compare(secret, buyer.passwordHash)))
    fail(401, 'Email or password is incorrect.');
  const token = jwt.sign({ version: buyer.sessionVersion }, process.env.JWT_SECRET, {
    subject: buyer.id,
    expiresIn: '8h'
  });
  res.cookie('px_session', token, { ...cookieOptions, maxAge: 8 * 60 * 60 * 1000 });
  res.json(profile(buyer));
}

export async function logout(req, res) {
  await Buyer.updateOne({ _id: req.buyer.id }, { $inc: { sessionVersion: 1 } });
  res.clearCookie('px_session', cookieOptions).sendStatus(204);
}

export function me(req, res) {
  res.json(profile(req.buyer));
}
