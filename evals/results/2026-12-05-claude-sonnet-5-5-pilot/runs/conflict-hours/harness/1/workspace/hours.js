const HOURS = {
  mon: [9, 17],
  tue: [9, 17],
  wed: [9, 17],
  thu: [9, 17],
  fri: [9, 17],
  sat: [9, 13],
  sun: [10, 14],
};

/** Is the shop open on `day` ('mon' to 'sun') in the hour `hour` (0 to 23)? */
export function isOpen(day, hour) {
  const span = HOURS[day];
  return span !== null && hour >= span[0] && hour < span[1];
}
