import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Mutant: the note is right, but it sorts the task list in place. */
export function handover(tasks) {
  return tasks
    .sort((a, b) => a.title.localeCompare(b.title))
    .filter((task) => task.status === 'open')
    .map((task) => `- ${task.title}`)
    .join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
  console.log(handover(tasks));
}
