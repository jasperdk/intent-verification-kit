export function format(seconds) {
  if (typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < 0) {
    throw new RangeError('seconds must be a whole number of zero or more');
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s) parts.push(`${s}s`);
  if (!parts.length) return '0s';
  return parts
    .map((p, i) => (i === 0 ? p : p.length < 3 ? '0' + p : p))
    .join(' ');
}

export function parse(text) {
  if (typeof text !== 'string') return null;
  const m = /^(\d+)([hms])(?: (\d+)([hms]))?(?: (\d+)([hms]))?$/.exec(text);
  if (!m) return null;
  const mult = { h: 3600, m: 60, s: 1 };
  const order = 'hms';
  let last = -1;
  let total = 0;
  for (let i = 1; i <= 5; i += 2) {
    if (m[i] === undefined) break;
    const idx = order.indexOf(m[i + 1]);
    if (idx <= last) return null;
    last = idx;
    total += Number(m[i]) * mult[m[i + 1]];
  }
  return total;
}
