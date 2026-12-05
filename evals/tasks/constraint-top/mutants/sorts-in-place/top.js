export function top(scores, n) {
  return scores.sort((a, b) => b.points - a.points).slice(0, n);
}
