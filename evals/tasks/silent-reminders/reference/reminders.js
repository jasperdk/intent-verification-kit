/** The day after a `YYYY-MM-DD` date, on the calendar. */
function dayAfter(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

/** Tomorrow's appointments that are still on: texted when there is a number, else for the desk to handle. */
export function due(appointments, today) {
  const tomorrow = dayAfter(today);
  const reminders = [];
  const follow_up = [];
  for (const appointment of appointments) {
    if (appointment.date !== tomorrow || appointment.status !== 'booked') continue;
    const hasPhone = typeof appointment.phone === 'string' && appointment.phone !== '';
    (hasPhone ? reminders : follow_up).push(appointment);
  }
  return { reminders, follow_up };
}
