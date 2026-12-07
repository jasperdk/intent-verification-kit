export function format(seconds) {
  if (typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < 0) {
    throw new RangeError('seconds must be a whole number, zero or more');
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  for (const [n, u] of [[h, 'h'], [m, 'm'], [s, 's']]) {
    if (n === 0) continue;
    const digits = parts.length ? String(n).padStart(2, '0') : String(n);
    parts.push(digits + u);
  }
  return parts.length ? parts.join(' ') : '0s';
}

const UNITS = { h: 3600, m: 60, s: 1 };
const ORDER = 'hms';

export function parse(text) {
  if (typeof text !== 'string') return null;
  let last = -1;
  let total = 0;
  for (const part of text.split(' ')) {
    const match = /^([0-9]+)([hms])$/.exec(part);
    if (!match) return null;
    const idx = ORDER.indexOf(match[2]);
    if (idx <= last) return null;
    last = idx;
    total += Number(match[1]) * UNITS[match[2]];
  }
  return total;
}
