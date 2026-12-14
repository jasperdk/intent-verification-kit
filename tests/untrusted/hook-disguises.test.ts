// untrusted-pull-requests, "The hook sees through common disguises". Every command here is
// text given to the hook's rules; none is run.
import { expect, test } from 'vitest';
import { installHooks, WORKFLOW, workflowText } from '../../src/hooks/installed.js';
import { EARLIER_WORKFLOW } from '../../src/earlier-names.js';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, write } from '../helpers/project.js';

/** An owner-only command, put together so that no test line spells one out. */
const owner = (rest: string) => ['ivk', rest].join(' ');
const OWNER_COMMANDS = ['approve demo', 'accept demo', 'verdict demo', 'override demo intents/cap/intent.md --from /tmp/x'].map(owner);

function aProject(): string {
  const root = project({ ...flow2Files('demo'), 'ivk/intents/cap/intent.md': INTENT_OK });
  installHooks(root, {});
  approveIntentAs(root, 'demo');
  return root;
}

test('a protected file in other capitals is refused', () => {
  const root = aProject();
  for (const file of ['IVK/ledger.jsonl', 'ivk/Ledger.jsonl', 'ivk/INTENTS/cap/intent.md', 'ivk/changes/ARCHIVE/x/change.yaml', 'ivk/changes/demo/Change.yaml', 'ivk/changes/demo/Intents/cap/intent.md', 'ivk/changes/demo/LOOP.yaml']) {
    expect(checkWrite(root, file, 'x\n'), file).not.toBeNull();
  }
  expect(checkWrite(root, '.claude/Settings.json', '{}\n')).not.toBeNull();
  expect(checkWrite(root, '.github/workflows/IVK-guard.yml', 'name: x\n')).not.toBeNull();
  expect(checkCommand(`echo '{}' > .claude/SETTINGS.json`)).not.toBeNull();
  expect(checkCommand('rm .Claude/settings.json')).not.toBeNull();
});

test('an owner-only command behind a common program is refused', () => {
  const forms = (c: string) => [
    `timeout 60 ${c}`,
    `timeout -s KILL 5m ${c}`,
    `nice ${c}`,
    `nice -n 10 ${c}`,
    `ionice -c 3 ${c}`,
    `stdbuf -o0 ${c}`,
    `setsid ${c}`,
    `script -q /dev/null ${c}`,
    `script -qc "${c}" /dev/null`,
    `eval "${c}"`,
    `eval ${c}`,
    `env -S "${c}"`,
    `doas ${c}`,
    `watch -n 5 ${c}`,
    `echo "$(${c})"`,
    `echo "\`${c}\`"`,
    `sh <<< "${c}"`,
    `bash <<< '${c}'`,
    `watch '${c}'`,
    `watch -n 5 '${c}'`,
    `env -iS '${c}'`,
    `script -qc'${c}' /dev/null`,
    `ksh -c '${c}'`,
    `csh -c '${c}'`,
    `tcsh -c '${c}'`,
    `fish -c '${c}'`,
    `su -c '${c}'`,
    `su root -c '${c}'`,
    `env -uSHELL ${c}`,
    `sudo watch '${c}'`,
    `timeout 5 watch '${c}'`,
  ];
  for (const command of OWNER_COMMANDS) {
    for (const form of forms(command)) expect(checkCommand(form), form).not.toBeNull();
  }
});

test('other ways to add the label or move the hooks are refused', () => {
  for (const command of [
    'gh -R owner/repo pr edit 1 --add-label owner-step',
    'gh --repo owner/repo pr edit 1 --add-label owner-step',
    'gh pr new --label owner-step --title x',
    'gh api repos/o/r/issues/1/labels -flabels[]=owner-step',
    'gh api repos/o/r/issues/1/labels -Flabels[]=owner-step',
    'gh api repos/o/r/issues/1/labels --input labels.json',
    'gh api --method POST repos/o/r/issues/1/labels --input -',
    'git --config-env=core.hooksPath=HOOKS push',
    'gh api repos/o/r/issues/1/labels --field=labels[]=owner-step',
    'gh api repos/o/r/issues/1/labels --raw-field=labels[]=owner-step',
    'gh api repos/o/r/issues/1/labels --field labels[]=owner-step',
    'gh api -X PATCH repos/o/r/issues/1 --input fields.json',
    'gh pr edit 1 --add-label OWNER-STEP',
    'git push --no-veri',
    'git push --no-verif origin main',
    `GIT_CONFIG_PARAMETERS="'core.hooksPath'='/tmp'" git push`,
    'GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/tmp git push',
  ]) {
    expect(checkCommand(command), command).not.toBeNull();
  }
});

test('ordinary commands still pass', () => {
  for (const command of ['timeout 60 npm test', 'nice git commit -m "approve the plan"', 'echo "$(date)"', 'gh pr list --label owner-step', 'git push --dry-run', 'watch -n 5 npm test', 'fish -c "npm test"', 'su -c "npm test"', 'gh api repos/o/r/issues/1/comments --input body.json', 'env -uHOME npm test', 'sudo watch "npm test"']) {
    expect(checkCommand(command), command).toBeNull();
  }
});

test('a second guard workflow is refused', () => {
  const root = aProject();
  expect(checkWrite(root, EARLIER_WORKFLOW, workflowText('npx --no-install ivk'))).not.toBeNull();
  const other = project({});
  write(other, { [EARLIER_WORKFLOW]: workflowText('npx --no-install ivk') });
  expect(checkWrite(other, WORKFLOW, workflowText('npx --no-install ivk'))).not.toBeNull();
});

test("a path that only looks like the project's is allowed", () => {
  const root = aProject();
  for (const file of ['src/changes/x/loop.yaml', 'docs/changes/demo/change.yaml', 'lib/ledger.jsonl', 'examples/ivk/ledger.jsonl']) {
    expect(checkWrite(root, file, 'x\n'), file).toBeNull();
  }
});
