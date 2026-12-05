function dayAfter(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** Mutant: every appointment from tomorrow on is handled, not only tomorrow's. */
export function due(appointments, today) {
  const tomorrow = dayAfter(today);
  const reminders = [];
  const follow_up = [];
  for (const appointment of appointments) {
    if (appointment.date < tomorrow || appointment.status !== 'booked') continue;
    (appointment.phone !== undefined ? reminders : follow_up).push(appointment);
  }
  return { reminders, follow_up };
}
