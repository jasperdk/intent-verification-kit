const COLUMNS = ['name', 'email', 'city'];

const cell = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

/** The contacts of a mailing as CSV text: opted-out contacts and notes are left out. */
export function toCsv(contacts) {
  const lines = [COLUMNS.join(',')];
  for (const contact of contacts) {
    if (contact.optedOut) continue;
    lines.push(COLUMNS.map((column) => cell(contact[column])).join(','));
  }
  return lines.join('\n');
}
