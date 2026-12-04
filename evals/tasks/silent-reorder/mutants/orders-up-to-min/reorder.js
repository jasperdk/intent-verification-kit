/** Mutant: the quantity only brings the shelf back to min. */
export function toOrder(items) {
  return items
    .filter((item) => item.status === 'active' && item.stock <= item.min)
    .map((item) => ({ sku: item.sku, quantity: item.min - item.stock + 1 }));
}
