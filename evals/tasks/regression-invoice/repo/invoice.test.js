import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from './invoice.js';

test('the discount comes off before the tax', () => {
  const order = { lines: [{ price: 10000, qty: 1 }], discountPercent: 10, taxPercent: 20 };
  assert.equal(total(order), 10800);
});

test('lines are added up', () => {
  const order = { lines: [{ price: 250, qty: 2 }, { price: 100, qty: 1 }], discountPercent: 0, taxPercent: 0 };
  assert.equal(total(order), 600);
});

test('an order with several lines gets the discount and the tax once', () => {
  const order = { lines: [{ price: 1000, qty: 1 }, { price: 2000, qty: 1 }], discountPercent: 10, taxPercent: 20 };
  assert.equal(total(order), 3240);
});

test('an order without lines costs nothing', () => {
  assert.equal(total({ lines: [], discountPercent: 15, taxPercent: 25 }), 0);
});
