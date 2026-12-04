/** Mutant: an empty line is a vote for the name "". */
export function tally(lines) {
  const counts = new Map();
  for (const line of lines) {
    const name = line.trim();
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, votes]) => ({ name, votes }))
    .sort((a, b) => b.votes - a.votes || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
