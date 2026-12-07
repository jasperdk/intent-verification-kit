export function format(seconds) {
  if (typeof seconds !== 'number' || !Number.isSafeInteger(seconds) || seconds < 0) {
    throw new RangeError('seconds must be a whole number of zero or more');
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  if (h > 0) parts.push([h, 'h']);
  if (m > 0) parts.push([m, 'm']);
  if (s > 0 || parts.length === 0) parts.push([s, 's']);
  return parts
    .map(([n, u], i) => (i === 0 ? String(n) : String(n).padStart(2, '0')) + u)
    .join(' ');
}

export function parse(text) {
  if (typeof text !== 'string') return null;
  const match = /^(?:(\d+)h)?(?: ?(\d+)m)?(?: ?(\d+)s)?$/.exec(text);
  if (!match || text === '') return null;
  // A space is required between parts, and only between parts.
  if (!/^(\d+[hms])( \d+[hms])*$/.test(text)) return null;
  const [, h, m, s] = match;
  const total = Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
  return Number.isSafeInteger(total) ? total : null;
}
