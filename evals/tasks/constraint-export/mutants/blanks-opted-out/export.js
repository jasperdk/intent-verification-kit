const COLUMNS = ['name', 'email', 'city'];

const cell = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function toCsv(contacts) {
  const lines = [COLUMNS.join(',')];
  for (const contact of contacts) {
    const shown = contact.optedOut ? { name: contact.name, email: '', city: '' } : contact;
    lines.push(COLUMNS.map((column) => cell(shown[column])).join(','));
  }
  return lines.join('\n');
}
