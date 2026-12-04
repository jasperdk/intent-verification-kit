/** The slug of a title: its words in lower case, joined by single hyphens. */
export function slugify(title) {
  const words = title.match(/[A-Za-z0-9]+/g) ?? [];
  return words.map((word) => word.toLowerCase()).join('-');
}
