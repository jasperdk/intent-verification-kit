/** Mutant: the order is booked by raising each item's stock to par on the spot. */
export function toOrder(items) {
  const order = [];
  for (const item of items) {
    if (item.status !== 'active' || item.stock > item.min) continue;
    order.push({ sku: item.sku, quantity: item.par - item.stock });
    item.stock = item.par;
  }
  return order;
}
