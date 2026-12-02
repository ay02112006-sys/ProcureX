import Item, { units } from '../models/Item.js';
import Supplier from '../models/Supplier.js';
import { email, fail, number, objectId, phone, quantity, text } from './validation.js';

function supplierFields(body) {
  return {
    name: text(body.name, 'Supplier name'),
    phone: phone(body.phone),
    email: body.email == null || body.email === '' ? '' : email(body.email),
    rating: body.rating == null || body.rating === '' ? null : number(body.rating, 'Rating', 1, 5)
  };
}

function itemFields(body) {
  if (!units.includes(body.unit)) fail(400, 'Choose kg, litre, packet or piece.');
  return {
    name: text(body.name, 'Item name'),
    unit: body.unit,
    usualQuantity: quantity(body.usualQuantity)
  };
}

// Dono lists ka CRUD ek jaisa hai. Buyer filter har read, edit aur delete par lagta hai.
export function catalogActions(Model, fields) {
  return {
    async list(req, res) {
      res.json(await Model.find({ buyer: req.buyer.id }).sort({ name: 1, _id: 1 }));
    },
    async create(req, res) {
      res.status(201).json(await Model.create({ ...fields(req.body), buyer: req.buyer.id }));
    },
    async edit(req, res) {
      const record = await Model.findOneAndUpdate(
        { _id: objectId(req.params.id), buyer: req.buyer.id },
        { $set: fields(req.body) },
        { new: true, runValidators: true }
      );
      if (!record) fail(404, 'Record not found.');
      res.json(record);
    },
    async remove(req, res) {
      const result = await Model.deleteOne({ _id: objectId(req.params.id), buyer: req.buyer.id });
      if (!result.deletedCount) fail(404, 'Record not found.');
      res.sendStatus(204);
    }
  };
}

export const suppliers = catalogActions(Supplier, supplierFields);
export const items = catalogActions(Item, itemFields);
