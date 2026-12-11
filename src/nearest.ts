/** The Levenshtein distance between two keys. */
function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/** The known name at the same level nearest to `name`, within edit distance 2. */
export function nearest(name: string, candidates: string[]): string | undefined {
  let best: { name: string; distance: number } | undefined;
  for (const candidate of candidates) {
    const d = distance(name, candidate);
    if (d <= 2 && (best === undefined || d < best.distance)) best = { name: candidate, distance: d };
  }
  return best?.name;
}

/** What is said of the key `name` of the map `map` ('' for the top level), which knows only `candidates`. */
export function unknownKey(map: string, name: string, candidates: string[]): string {
  const suggestion = nearest(name, candidates);
  return `unknown key "${map === '' ? name : `${map}.${name}`}"${suggestion ? `: did you mean "${suggestion}"?` : ''}`;
}
