/** What to order: active items whose stock has reached what is usually sold before the next delivery, up to par. */
export function toOrder(items) {
  return items
    .filter((item) => item.status === 'active' && item.stock <= item.min)
    .map((item) => ({ sku: item.sku, quantity: item.par - item.stock }));
}
