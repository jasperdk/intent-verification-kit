export function top(scores, n) {
  const sorted = [...scores].sort((a, b) => b.points - a.points);
  sorted.forEach((entry, index) => {
    entry.rank = index + 1;
  });
  return sorted.slice(0, n);
}
