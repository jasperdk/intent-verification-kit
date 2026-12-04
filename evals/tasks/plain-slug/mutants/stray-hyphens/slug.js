/** Mutant: runs of separators collapse, but hyphens at the ends stay. */
export function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
