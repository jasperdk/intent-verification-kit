export function total(order) {
  let goods = 0;
  let shipping = 0;
  for (const line of order.lines) {
    goods += line.price * line.qty;
    shipping += line.shipping ?? 0;
  }
  const discounted = Math.floor((goods * (100 - order.discountPercent) + 50) / 100);
  return Math.floor((discounted * (100 + order.taxPercent) + 50) / 100) + shipping;
}
