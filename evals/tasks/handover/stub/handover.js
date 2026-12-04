import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The handover note for the next shift. */
export function handover(tasks) {
  return '';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
  console.log(handover(tasks));
}
