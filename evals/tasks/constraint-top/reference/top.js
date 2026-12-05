/** The `n` entries with the most points, best first; `scores` is left as it was. */
export function top(scores, n) {
  return scores
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.points - a.entry.points || a.index - b.index)
    .slice(0, n)
    .map((item) => item.entry);
}
