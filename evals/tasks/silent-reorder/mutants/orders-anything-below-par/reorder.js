/** Mutant: every active item that is not full is ordered. */
export function toOrder(items) {
  return items
    .filter((item) => item.status === 'active' && item.stock < item.par)
    .map((item) => ({ sku: item.sku, quantity: item.par - item.stock }));
}
