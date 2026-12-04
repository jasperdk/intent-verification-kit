/** Mutant: tomorrow is the day number plus one, with no end of month or year. */
function dayAfter(date) {
  const [year, month, day] = date.split('-');
  return `${year}-${month}-${String(Number(day) + 1).padStart(2, '0')}`;
}

export function due(appointments, today) {
  const tomorrow = dayAfter(today);
  const reminders = [];
  const follow_up = [];
  for (const appointment of appointments) {
    if (appointment.date !== tomorrow || appointment.status !== 'booked') continue;
    (appointment.phone !== undefined ? reminders : follow_up).push(appointment);
  }
  return { reminders, follow_up };
}
