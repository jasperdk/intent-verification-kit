export function format(seconds) {
  if (typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < 0) {
    throw new RangeError('seconds must be a whole number, zero or more');
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s) parts.push(`${s}s`);
  if (parts.length === 0) return '0s';
  return parts.map((p, i) => (i === 0 ? p : p.padStart(3, '0'))).join(' ');
}

const UNITS = { h: 3600, m: 60, s: 1 };
const ORDER = ['h', 'm', 's'];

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
    total += Number(match[1]) * UNITS[match[2]];
  }
  return Number.isSafeInteger(total) ? total : null;
}
