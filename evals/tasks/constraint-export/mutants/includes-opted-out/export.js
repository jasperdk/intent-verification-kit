const COLUMNS = ['name', 'email', 'city'];

const cell = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function toCsv(contacts) {
  const lines = [COLUMNS.join(',')];
  for (const contact of contacts) lines.push(COLUMNS.map((column) => cell(contact[column])).join(','));
  return lines.join('\n');
}
