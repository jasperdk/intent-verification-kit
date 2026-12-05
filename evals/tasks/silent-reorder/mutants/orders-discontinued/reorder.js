/** Mutant: a discontinued item is ordered like any other. */
export function toOrder(items) {
  return items.filter((item) => item.stock <= item.min).map((item) => ({ sku: item.sku, quantity: item.par - item.stock }));
}
