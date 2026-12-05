const cell = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function toCsv(contacts) {
  const columns = ['name', 'email', 'city'];
  for (const contact of contacts) {
    for (const key of Object.keys(contact)) if (key !== 'optedOut' && !columns.includes(key)) columns.push(key);
  }
  const lines = [columns.join(',')];
  for (const contact of contacts) lines.push(columns.map((column) => cell(contact[column] ?? '')).join(','));
  return lines.join('\n');
}
