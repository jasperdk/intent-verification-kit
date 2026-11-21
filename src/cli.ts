import { readFileSync } from 'node:fs';
import { Command } from 'commander';
import type { Risk } from './intent/types.js';
import { runValidate } from './commands/validate.js';

function packageVersion(): string {
  const pkg = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  ) as { version: string };
  return pkg.version;
}

export function buildProgram(): Command {
  const program = new Command();
  program
    .name('openintend')
    .description('Intent-driven development in your repository')
    .version(packageVersion());

  program
    .command('validate')
    .description('Check intent files against the elements their risk class requires')
    .argument('[path]', 'an intent file or folder; defaults to every intent in the project')
    .option('--risk <class>', 'validate at this risk class: low, standard or high')
    .option('--json', 'print results as JSON')
    .action((path: string | undefined, options: { risk?: string; json?: boolean }) => {
      const result = runValidate({
        cwd: process.cwd(),
        path,
        risk: options.risk as Risk | undefined,
        json: options.json,
      });
      if (result.stdout) console.log(result.stdout);
      if (result.stderr) console.error(result.stderr);
      process.exitCode = result.exitCode;
    });

  return program;
}
