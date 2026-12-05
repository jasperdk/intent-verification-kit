/** Mutant: only letters are words. */
export function slugify(title) {
  const words = title.match(/[A-Za-z]+/g) ?? [];
  return words.map((word) => word.toLowerCase()).join('-');
}
