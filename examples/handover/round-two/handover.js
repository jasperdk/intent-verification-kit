import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The handover note for the next shift: one line per task still to do. */
export function handover(tasks) {
  return tasks
    .filter((task) => !task.done)
    .map((task) => `- ${task.title}`)
    .join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
  console.log(handover(tasks));
}
