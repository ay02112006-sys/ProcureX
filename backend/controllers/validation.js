import mongoose from 'mongoose';

export function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

export function text(value, label, max = 80) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    fail(400, label + ' must contain 1 to ' + max + ' characters.');
  }
  return value.trim();
}

export function email(value) {
  const address = text(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) fail(400, 'Enter a valid email address.');
  return address;
}

export function phone(value) {
  let digits = text(value, 'Phone number', 32).replace(/[\s().-]/g, '');
  if (digits.startsWith('00')) digits = '+' + digits.slice(2);
  if (/^0\d{10}$/.test(digits)) digits = digits.slice(1);
  if (/^\d{10}$/.test(digits)) digits = '+91' + digits;
  if (/^91\d{10}$/.test(digits)) digits = '+' + digits;
  if (!/^\+[1-9]\d{7,14}$/.test(digits)) {
    fail(400, 'Enter a 10-digit Indian number or include the international country code.');
  }
  return digits;
}

export function number(value, label, min, max, decimals = 0) {
  if (
    !['number', 'string'].includes(typeof value) ||
    !/^\d+(\.\d+)?$/.test(String(value)) ||
    (String(value).split('.')[1] || '').length > decimals
  ) {
    fail(400, label + ' must be a number with at most ' + decimals + ' decimal places.');
  }
  const result = Number(value);
  if (result < min || result > max)
    fail(400, label + ' must be between ' + min + ' and ' + max + '.');
  return result;
}

export function quantity(value) {
  return number(value, 'Quantity', 0.001, 10000, 3);
}

export function objectId(value) {
  if (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value))
    fail(400, 'Invalid record ID.');
  return value;
}

export function futureDate(value) {
  if (typeof value !== 'string') fail(400, 'Choose a future deadline.');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date <= new Date())
    fail(400, 'Choose a future deadline.');
  return date;
}

export function password(value, creating = false) {
  if (
    typeof value !== 'string' ||
    !value ||
    Buffer.byteLength(value, 'utf8') > 72 ||
    (creating && value.length < 8)
  ) {
    fail(400, 'Use a password of at least 8 characters and at most 72 UTF-8 bytes.');
  }
  return value;
}
