/** Mutant: names are compared without regard to capitals, and the first spelling is kept. */
export function tally(lines) {
  const counts = new Map();
  for (const line of lines) {
    const name = line.trim();
    if (name === '') continue;
    const key = name.toLowerCase();
    const entry = counts.get(key) ?? { name, votes: 0 };
    entry.votes += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.votes - a.votes || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
