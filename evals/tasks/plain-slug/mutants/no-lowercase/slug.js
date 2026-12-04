/** Mutant: the words keep their capitals. */
export function slugify(title) {
  const words = title.match(/[A-Za-z0-9]+/g) ?? [];
  return words.join('-');
}
