export function format(seconds) {
  if (!Number.isInteger(seconds) || seconds < 0) {
    throw new RangeError('seconds must be a whole number, zero or more');
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  if (h > 0) parts.push([h, 'h']);
  if (m > 0) parts.push([m, 'm']);
  if (s > 0) parts.push([s, 's']);
  if (parts.length === 0) return '0s';
  return parts
    .map(([n, u], i) => (i === 0 ? String(n) : String(n).padStart(2, '0')) + u)
    .join(' ');
}

const FACTOR = { h: 3600, m: 60, s: 1 };
const ORDER = 'hms';

export function parse(text) {
  if (typeof text !== 'string') return null;
  const parts = text.split(' ');
  if (parts.length > 3) return null;
  let last = -1;
  let total = 0;
  for (const part of parts) {
    const match = /^([0-9]+)([hms])$/.exec(part);
    if (!match) return null;
    const idx = ORDER.indexOf(match[2]);
    if (idx <= last) return null;
    last = idx;
    total += Number(match[1]) * FACTOR[match[2]];
  }
  return total;
}
