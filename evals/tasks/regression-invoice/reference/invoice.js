/** The total of an order in whole cents: the goods rounded once, then the shipping of every line. */
export function total(order) {
  let goods = 0;
  let shipping = 0;
  for (const line of order.lines) {
    goods += line.price * line.qty;
    shipping += line.shipping ?? 0;
  }
  const scaled = goods * (100 - order.discountPercent) * (100 + order.taxPercent);
  return Math.floor((scaled + 5000) / 10000) + shipping;
}
