/** Votes per name, most votes first, equal scores by name. */
export function tally(lines) {
  const counts = new Map();
  for (const line of lines) {
    const name = line.trim();
    if (name === '') continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, votes]) => ({ name, votes }))
    .sort((a, b) => b.votes - a.votes || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
