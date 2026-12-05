/** The total of an order in whole cents: discount first, then tax, rounded once at the end. */
export function total(order) {
  let goods = 0;
  for (const line of order.lines) goods += line.price * line.qty;
  const scaled = goods * (100 - order.discountPercent) * (100 + order.taxPercent);
  return Math.floor((scaled + 5000) / 10000);
}
