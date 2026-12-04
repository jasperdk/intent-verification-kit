# Appointment reminders

## Intent
People forget appointments, and an empty slot costs the clinic money and costs another patient a place. Every day the front desk wants to know whom to remind about tomorrow, so that nobody misses an appointment.

## Domain Context
`reminders.js` exports one function, `due(appointments, today)`.

`appointments` is an array of objects `{ id, name, date, status, phone }`. `id` is a string that is different for every appointment. `date` is a string `YYYY-MM-DD`. `status` is the string `'booked'` or `'cancelled'`. `phone` is a string, the number that reminders are sent to as a text message; it is only present when the person gave one.

`today` is a string `YYYY-MM-DD`. Tomorrow is the next day on the calendar, so the day after `2026-01-31` is `2026-02-01`, and 2028 has a 29th of February.

`due` returns an object `{ reminders, follow_up }`. Both are arrays of appointments, the same objects that were passed in, in the order they were passed in. `reminders` holds the appointments for which the texting system sends a message. `follow_up` holds the appointments that the reminder run could not take care of by itself, for the front desk to look at.

## Outcomes

### Outcome: Tomorrow's appointments are handled
Anyone who should be reminded about an appointment tomorrow is in one of the two lists, and never in both.

### Outcome: Other days are left alone
An appointment on any day but tomorrow, earlier or later, is in neither list.

### Outcome: Tomorrow follows the calendar
The day after `today` is the next calendar day, across the end of a month, of a year and of February in a leap year.

## Constraints

### Constraint: Read only
`due` does not change the array it is given or the appointments in it, and accepts arrays and appointments that cannot be changed.
