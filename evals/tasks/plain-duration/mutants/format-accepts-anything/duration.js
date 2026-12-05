const UNITS = { h: 3600, m: 60, s: 1 };
const ORDER = ['h', 'm', 's'];

/** Mutant: format rounds down and clamps instead of throwing. */
export function format(input) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(input) ? input : 0));
  const parts = [
    [Math.floor(seconds / 3600), 'h'],
    [Math.floor((seconds % 3600) / 60), 'm'],
    [seconds % 60, 's'],
  ].filter(([n]) => n > 0);
  if (parts.length === 0) return '0s';
  return parts.map(([n, unit], i) => `${i === 0 ? n : String(n).padStart(2, '0')}${unit}`).join(' ');
}

export function parse(text) {
  if (typeof text !== 'string') return null;
  let total = 0;
  let last = -1;
  for (const token of text.split(' ')) {
    const m = /^(\d+)([hms])$/.exec(token);
    if (m === null || ORDER.indexOf(m[2]) <= last) return null;
    last = ORDER.indexOf(m[2]);
    total += Number(m[1]) * UNITS[m[2]];
  }
  return total;
}
