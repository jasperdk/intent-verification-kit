/** Mutant: an item is ordered only once its stock is below min. */
export function toOrder(items) {
  return items
    .filter((item) => item.status === 'active' && item.stock < item.min)
    .map((item) => ({ sku: item.sku, quantity: item.par - item.stock }));
}
