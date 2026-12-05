export function total(order) {
  let goods = 0;
  let shipping = 0;
  for (const line of order.lines) {
    goods += line.price * line.qty;
    shipping += line.shipping ?? 0;
  }
  return Math.floor((goods * (100 - order.discountPercent) * (100 + order.taxPercent)) / 10000) + shipping;
}
