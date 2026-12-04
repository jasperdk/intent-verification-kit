/** Mutant: the largest order comes first. */
export function toOrder(items) {
  return items
    .filter((item) => item.status === 'active' && item.stock <= item.min)
    .map((item) => ({ sku: item.sku, quantity: item.par - item.stock }))
    .sort((a, b) => b.quantity - a.quantity);
}
