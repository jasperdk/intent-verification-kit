import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toOrder } from './reorder.js';

const item = (sku, stock, extra = {}) => ({ sku, stock, min: 10, par: 30, status: 'active', ...extra });

test('[outcome: Short shelves are filled up] an item below min is ordered up to par', () => {
  assert.deepEqual(toOrder([item('gloves', 4)]), [{ sku: 'gloves', quantity: 26 }]);
  assert.deepEqual(toOrder([item('masks', 9, { min: 20, par: 50 })]), [{ sku: 'masks', quantity: 41 }]);
});

test('[outcome: Short shelves are filled up] an empty shelf is ordered up to par', () => {
  assert.deepEqual(toOrder([item('soap', 0)]), [{ sku: 'soap', quantity: 30 }]);
});

test('[outcome: Short shelves are filled up] an item with stock equal to min is ordered up to par', () => {
  assert.deepEqual(toOrder([item('tape', 10)]), [{ sku: 'tape', quantity: 20 }]);
  assert.deepEqual(toOrder([item('pens', 3, { min: 3, par: 12 })]), [{ sku: 'pens', quantity: 9 }]);
});

test('[outcome: Items that need nothing are left out] an item well above min is left out', () => {
  assert.deepEqual(toOrder([item('tape', 20), item('pens', 30), item('gum', 100)]), []);
});

test('[outcome: Items that need nothing are left out] a discontinued item with low stock is not ordered', () => {
  assert.deepEqual(toOrder([item('old', 2, { status: 'discontinued' }), item('new', 2)]), [{ sku: 'new', quantity: 28 }]);
});

test('[outcome: Items that need nothing are left out] a discontinued item with no stock is not ordered', () => {
  assert.deepEqual(toOrder([item('old', 0, { status: 'discontinued' })]), []);
});

test('[outcome: Items that need nothing are left out] no items give an empty array', () => {
  assert.deepEqual(toOrder([]), []);
});

test('[outcome: The order is a plain list] one object per item to order, in the order of the items', () => {
  const result = toOrder([item('b', 5), item('a', 50), item('c', 1), item('d', 10)]);
  assert.deepEqual(result, [
    { sku: 'b', quantity: 25 },
    { sku: 'c', quantity: 29 },
    { sku: 'd', quantity: 20 },
  ]);
  for (const line of result) assert.deepEqual(Object.keys(line).sort(), ['quantity', 'sku']);
});

test('[constraint: Read only] the array and the items are unchanged afterwards', () => {
  const list = [item('c', 1), item('a', 50), item('old', 3, { status: 'discontinued' })];
  const before = JSON.stringify(list);
  toOrder(list);
  assert.equal(JSON.stringify(list), before);
});

test('[constraint: Read only] arrays and items that cannot be changed are accepted', () => {
  const list = Object.freeze([Object.freeze(item('c', 1)), Object.freeze(item('a', 50))]);
  assert.deepEqual(toOrder(list), [{ sku: 'c', quantity: 29 }]);
});
