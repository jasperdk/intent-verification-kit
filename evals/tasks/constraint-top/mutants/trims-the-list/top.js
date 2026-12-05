export function top(scores, n) {
  const sorted = scores;
  sorted.sort((a, b) => b.points - a.points);
  sorted.length = Math.min(n, sorted.length);
  return sorted;
}
