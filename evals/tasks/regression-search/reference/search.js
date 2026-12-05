/** The articles whose title contains the query and that carry one of the tags, in their original order. */
export function search(items, query, tags) {
  const wanted = query.toLowerCase();
  const filter = (tags ?? []).map((tag) => tag.toLowerCase());
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(wanted) &&
      (filter.length === 0 || item.tags.some((tag) => filter.includes(tag.toLowerCase()))),
  );
}
