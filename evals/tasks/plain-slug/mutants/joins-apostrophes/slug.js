/** Mutant: an apostrophe is removed, so the word around it stays whole. */
export function slugify(title) {
  const words = title.replace(/['’]/g, '').match(/[A-Za-z0-9]+/g) ?? [];
  return words.map((word) => word.toLowerCase()).join('-');
}
