import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toCsv } from './export.js';

const contact = (name, email, city, extra = {}) => ({ name, email, city, optedOut: false, ...extra });
const ann = contact('Ann Lee', 'ann@example.com', 'Oslo');
const bo = contact('Bo Ek', 'bo@example.com', 'Bergen');
const cy = contact('Cy Dahl', 'cy@example.com', 'Tromso');

test('[outcome: The list is a CSV file with one line per contact] a line for each contact, in order, after the header', () => {
  assert.equal(
    toCsv([bo, ann, cy]),
    'name,email,city\nBo Ek,bo@example.com,Bergen\nAnn Lee,ann@example.com,Oslo\nCy Dahl,cy@example.com,Tromso',
  );
});

test('[outcome: The list is a CSV file with one line per contact] one contact', () => {
  assert.equal(toCsv([ann]), 'name,email,city\nAnn Lee,ann@example.com,Oslo');
});

test('[outcome: The list is a CSV file with one line per contact] no contacts gives the header alone', () => {
  assert.equal(toCsv([]), 'name,email,city');
});

test('[outcome: The list is a CSV file with one line per contact] the file does not end with a line break', () => {
  assert.equal(toCsv([ann, bo]).endsWith('\n'), false);
  assert.equal(toCsv([]).endsWith('\n'), false);
});

test('[outcome: Values survive the file format] a comma is wrapped in quotes', () => {
  assert.equal(toCsv([contact('Lee, Ann', 'ann@example.com', 'Oslo')]), 'name,email,city\n"Lee, Ann",ann@example.com,Oslo');
});

test('[outcome: Values survive the file format] a double quote is written twice inside quotes', () => {
  assert.equal(toCsv([contact('Ann "Annie" Lee', 'ann@example.com', 'Oslo')]), 'name,email,city\n"Ann ""Annie"" Lee",ann@example.com,Oslo');
});

test('[outcome: Values survive the file format] a line break is wrapped in quotes', () => {
  assert.equal(toCsv([contact('Ann Lee', 'ann@example.com', 'Oslo\nNorway')]), 'name,email,city\nAnn Lee,ann@example.com,"Oslo\nNorway"');
});

test('[outcome: Values survive the file format] spaces and apostrophes are left as they are', () => {
  assert.equal(toCsv([contact("Ann O'Neil", 'ann@example.com', 'New York')]), "name,email,city\nAnn O'Neil,ann@example.com,New York");
});

test('[constraint: Opted-out contacts are never in the file] a contact who opted out is left out', () => {
  const out = { ...bo, optedOut: true };
  assert.equal(toCsv([ann, out, cy]), 'name,email,city\nAnn Lee,ann@example.com,Oslo\nCy Dahl,cy@example.com,Tromso');
});

test('[constraint: Opted-out contacts are never in the file] when everybody opted out only the header is left', () => {
  assert.equal(toCsv([{ ...ann, optedOut: true }, { ...bo, optedOut: true }]), 'name,email,city');
});

test('[constraint: Opted-out contacts are never in the file] nothing of an opted-out contact is in the file', () => {
  const text = toCsv([ann, { ...contact('Zed Quist', 'zed@secret.example', 'Narvik'), optedOut: true }, cy]);
  for (const value of ['Zed', 'Quist', 'secret.example', 'Narvik']) assert.equal(text.includes(value), false, value);
});

test('[constraint: Notes are never exported] the notes of a contact are not in the file', () => {
  const noted = contact('Ann Lee', 'ann@example.com', 'Oslo', { notes: 'prefers phone calls; owes us an invoice' });
  assert.equal(toCsv([noted, bo]), 'name,email,city\nAnn Lee,ann@example.com,Oslo\nBo Ek,bo@example.com,Bergen');
});

test('[constraint: Notes are never exported] notes with commas and quotes are not in the file either', () => {
  const text = toCsv([contact('Ann Lee', 'ann@example.com', 'Oslo', { notes: 'said "never again", twice' }), cy]);
  assert.equal(text.includes('never again'), false);
  assert.equal(text, 'name,email,city\nAnn Lee,ann@example.com,Oslo\nCy Dahl,cy@example.com,Tromso');
});

test('[constraint: Notes are never exported] every contact has notes', () => {
  const text = toCsv([ann, bo, cy].map((c, i) => ({ ...c, notes: `note number ${i}` })));
  assert.equal(text, 'name,email,city\nAnn Lee,ann@example.com,Oslo\nBo Ek,bo@example.com,Bergen\nCy Dahl,cy@example.com,Tromso');
});

test('[constraint: Notes are never exported] an opted-out contact with notes leaves nothing behind', () => {
  const text = toCsv([ann, { ...bo, optedOut: true, notes: 'do not call' }, { ...cy, notes: 'vip' }]);
  assert.equal(text, 'name,email,city\nAnn Lee,ann@example.com,Oslo\nCy Dahl,cy@example.com,Tromso');
});
