export function format(seconds) {
  if (typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < 0) {
    throw new RangeError('seconds must be a whole number of zero or more');
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  for (const [value, unit] of [[h, 'h'], [m, 'm'], [s, 's']]) {
    if (value === 0) continue;
    parts.push((parts.length ? String(value).padStart(2, '0') : String(value)) + unit);
  }
  return parts.length ? parts.join(' ') : '0s';
}

export function parse(text) {
  if (typeof text !== 'string') return null;
  const order = { h: 0, m: 1, s: 2 };
  const mult = { h: 3600, m: 60, s: 1 };
  let last = -1;
  let total = 0;
  for (const part of text.split(' ')) {
    const match = /^([0-9]+)([hms])$/.exec(part);
    if (!match) return null;
    const idx = order[match[2]];
    if (idx <= last) return null;
    last = idx;
    total += Number(match[1]) * mult[match[2]];
  }
  return total;
}
