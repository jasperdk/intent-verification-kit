const HOURS = { mon: [9, 17], tue: [9, 17], wed: [9, 17], thu: [9, 17], fri: [9, 17], sat: [9, 13], sun: [10, 14] };

export function isOpen(day, hour) {
  const [opens, closes] = HOURS[day];
  return hour >= opens && (day === 'sun' ? hour <= closes : hour < closes);
}
