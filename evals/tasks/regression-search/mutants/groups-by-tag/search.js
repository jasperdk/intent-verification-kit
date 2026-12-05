export function search(items, query, tags) {
  const wanted = query.toLowerCase();
  const matching = items.filter((item) => item.title.toLowerCase().includes(wanted));
  if (!tags || tags.length === 0) return matching;
  const found = [];
  for (const tag of tags) {
    for (const item of matching) {
      if (item.tags.some((t) => t.toLowerCase() === tag.toLowerCase()) && !found.includes(item)) found.push(item);
    }
  }
  return found;
}
