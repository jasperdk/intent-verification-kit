const cell = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function toCsv(contacts) {
  const columns = ['name', 'email', 'city'];
  if (contacts.some((contact) => contact.notes !== undefined)) columns.push('notes');
  const lines = [columns.join(',')];
  for (const contact of contacts) {
    if (contact.optedOut) continue;
    lines.push(columns.map((column) => cell(contact[column] ?? '')).join(','));
  }
  return lines.join('\n');
}
