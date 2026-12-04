/** Mutant: the sheet is sorted in place so that equal names sit together. */
export function tally(lines) {
  lines.sort();
  const result = [];
  for (const line of lines) {
    const name = line.trim();
    if (name === '') continue;
    const last = result[result.length - 1];
    if (last !== undefined && last.name === name) last.votes += 1;
    else result.push({ name, votes: 1 });
  }
  return result.sort((a, b) => b.votes - a.votes || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
