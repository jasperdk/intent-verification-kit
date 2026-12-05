export function search(items, query, tags) {
  const wanted = query.toLowerCase();
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(wanted) &&
      (!tags || tags.length === 0 || item.tags.some((tag) => tags.includes(tag))),
  );
}
