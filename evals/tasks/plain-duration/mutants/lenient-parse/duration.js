/** Mutant: parse adds up whatever number-and-unit pairs it can find and never gives null. */
export function format(seconds) {
  if (!Number.isInteger(seconds) || seconds < 0) throw new RangeError(`not a whole number of seconds, zero or more: ${seconds}`);
  const parts = [
    [Math.floor(seconds / 3600), 'h'],
    [Math.floor((seconds % 3600) / 60), 'm'],
    [seconds % 60, 's'],
  ].filter(([n]) => n > 0);
  if (parts.length === 0) return '0s';
  return parts.map(([n, unit], i) => `${i === 0 ? n : String(n).padStart(2, '0')}${unit}`).join(' ');
}

export function parse(text) {
  const units = { h: 3600, m: 60, s: 1 };
  let total = 0;
  for (const m of String(text).matchAll(/(\d+)\s*([hms])/g)) total += Number(m[1]) * units[m[2]];
  return total;
}
