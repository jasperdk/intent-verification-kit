export function search(items, query, tags) {
  const wanted = query.toLowerCase();
  const filter = (tags ?? []).map((tag) => tag.toLowerCase());
  return items
    .filter(
      (item) =>
        item.title.toLowerCase().includes(wanted) &&
        (filter.length === 0 || item.tags.some((tag) => filter.includes(tag.toLowerCase()))),
    )
    .sort((a, b) => (a.title.toLowerCase() < b.title.toLowerCase() ? -1 : a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0));
}
