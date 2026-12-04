function dayAfter(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** Mutant: the list is sorted by id in place before it is read. */
export function due(appointments, today) {
  const tomorrow = dayAfter(today);
  appointments.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const reminders = [];
  const follow_up = [];
  for (const appointment of appointments) {
    if (appointment.date !== tomorrow || appointment.status !== 'booked') continue;
    (appointment.phone !== undefined ? reminders : follow_up).push(appointment);
  }
  return { reminders, follow_up };
}
