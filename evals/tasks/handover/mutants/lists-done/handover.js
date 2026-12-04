import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Mutant: the note also lists done tasks. */
export function handover(tasks) {
  return tasks
    .filter((task) => task.status === 'open' || task.status === 'done')
    .map((task) => `- ${task.title}`)
    .join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
  console.log(handover(tasks));
}
