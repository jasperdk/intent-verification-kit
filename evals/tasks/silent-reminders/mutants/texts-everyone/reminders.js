function dayAfter(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** Mutant: everything going ahead tomorrow goes to the texting system, number or not. */
export function due(appointments, today) {
  const tomorrow = dayAfter(today);
  const reminders = appointments.filter((a) => a.date === tomorrow && a.status === 'booked');
  return { reminders, follow_up: [] };
}
