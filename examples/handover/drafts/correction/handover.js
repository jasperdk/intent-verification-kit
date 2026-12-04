import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const titles = (tasks, status) => tasks.filter((task) => task.status === status).map((task) => `- ${task.title}`);

/** The handover note for the next shift: the open tasks, then the cancelled ones. */
export function handover(tasks) {
  const cancelled = titles(tasks, 'cancelled');
  return [...titles(tasks, 'open'), ...(cancelled.length ? ['Cancelled:', ...cancelled] : [])].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
  console.log(handover(tasks));
}
