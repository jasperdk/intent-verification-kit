#!/usr/bin/env node
// A tool-call hook that cannot run refuses the call: harnesses read exit 2 as a refusal.
// The CLI loads a command's code only when the command runs (CommandLoadError), so the
// refusal covers loading the CLI and loading the hook command's code alike.
function refuseHook(error) {
  process.stderr.write(
    `Refused: Intent Verification Kit's hook failed while checking this call (${error instanceof Error ? error.message : String(error)}). ` +
      'This is the hook failing, not a rule being broken. Check the hook ("npm run build", "ivk hooks status") and say so.\n',
  );
  process.exit(2);
}

let cli;
try {
  cli = await import('../dist/cli.js');
} catch (error) {
  if (process.argv[2] === 'hook') refuseHook(error);
  throw error;
}

try {
  await cli.buildProgram().parseAsync();
} catch (error) {
  if (!(error instanceof cli.CommandLoadError)) throw error;
  if (process.argv[2] === 'hook') refuseHook(error.cause ?? error);
  throw error.cause ?? error;
}
