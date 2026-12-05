/** The articles whose title contains the query, ignoring case, in their original order. */
export function search(items, query) {
  const wanted = query.toLowerCase();
  return items.filter((item) => item.title.toLowerCase().includes(wanted));
}
