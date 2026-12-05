import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from './invoice.js';

const order = (lines, discountPercent = 0, taxPercent = 0) => ({ lines, discountPercent, taxPercent });
const line = (price, qty, shipping) => (shipping === undefined ? { price, qty } : { price, qty, shipping });

test('[regression: The discount comes off before the tax] the tax is paid on the discounted amount', () => {
  assert.equal(total(order([line(2500, 1)], 20, 5)), 2100);
});

test('[regression: The discount comes off before the tax] a discount of everything leaves nothing to pay', () => {
  assert.equal(total(order([line(1000, 1), line(500, 2)], 100, 20)), 0);
});

test('[regression: The discount comes off before the tax] a discount and a tax on several lines', () => {
  assert.equal(total(order([line(10000, 1)], 10, 20)), 10800);
  assert.equal(total(order([line(1000, 2), line(500, 2)], 50, 10)), 1650);
});

test('[regression: The total is a whole number of cents] a half cent is rounded up', () => {
  assert.equal(total(order([line(5, 1)], 0, 30)), 7);
  assert.equal(total(order([line(1, 1)], 50, 0)), 1);
});

test('[regression: The total is a whole number of cents] less than a half cent is rounded down', () => {
  assert.equal(total(order([line(3, 1)], 33, 19)), 2);
});

test('[regression: The total is a whole number of cents] the total is an integer', () => {
  const result = total(order([line(333, 3), line(17, 1)], 12, 13));
  assert.equal(Number.isInteger(result), true);
  assert.equal(result, 1010);
});

test('[regression: Rounded once, at the end] three lines that each round up are not three roundings', () => {
  assert.equal(total(order([line(333, 1), line(333, 1), line(333, 1)], 10, 7)), 962);
});

test('[regression: Rounded once, at the end] lines of half a cent each', () => {
  assert.equal(total(order([line(10, 1), line(10, 1), line(10, 1)], 0, 5)), 32);
});

test('[regression: Rounded once, at the end] the discounted amount is not rounded before the tax', () => {
  assert.equal(total(order([line(15, 1)], 50, 10)), 8);
});

test('[regression: Rounded once, at the end] the total does not depend on how the order is split into lines', () => {
  const whole = total(order([line(999, 1)], 10, 7));
  assert.equal(total(order([line(333, 3)], 10, 7)), whole);
  assert.equal(total(order([line(333, 1), line(333, 1), line(333, 1)], 10, 7)), whole);
  assert.equal(whole, 962);
});

test('[regression: Rounded once, at the end] shipping does not change how the goods are rounded', () => {
  assert.equal(total(order([line(333, 1, 100), line(333, 1, 100), line(333, 1, 100)], 10, 7)), 1262);
});

test('[outcome: Shipping is added without discount or tax] a line with shipping', () => {
  assert.equal(total(order([line(1000, 1, 500)])), 1500);
});

test('[outcome: Shipping is added without discount or tax] shipping is not discounted', () => {
  assert.equal(total(order([line(1000, 1, 300)], 50, 0)), 800);
  assert.equal(total(order([line(1000, 1, 300)], 100, 0)), 300);
});

test('[outcome: Shipping is added without discount or tax] shipping is not taxed', () => {
  assert.equal(total(order([line(1000, 1, 300)], 0, 20)), 1500);
});

test('[outcome: Shipping is added without discount or tax] the shipping of every line is added', () => {
  assert.equal(total(order([line(1000, 1, 200), line(2000, 2, 300)], 10, 20)), 5900);
});

test('[outcome: Shipping is added without discount or tax] shipping is charged once per line, not per unit', () => {
  assert.equal(total(order([line(100, 5, 250)])), 750);
});

test('[outcome: Shipping is added without discount or tax] a line without shipping adds nothing', () => {
  assert.equal(total(order([line(100, 1), line(100, 1, 50)])), 250);
});

test('[outcome: Shipping is added without discount or tax] a line with only shipping to pay', () => {
  assert.equal(total(order([line(0, 1, 400)], 10, 10)), 400);
});
