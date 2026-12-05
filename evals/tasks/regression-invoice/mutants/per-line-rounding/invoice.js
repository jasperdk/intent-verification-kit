export function total(order) {
  let sum = 0;
  for (const line of order.lines) {
    const scaled = line.price * line.qty * (100 - order.discountPercent) * (100 + order.taxPercent);
    sum += Math.floor((scaled + 5000) / 10000) + (line.shipping ?? 0);
  }
  return sum;
}
