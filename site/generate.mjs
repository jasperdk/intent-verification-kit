// Writes the page that is served, `public/index.html`, from its source `page.html`, the
// settings in `settings.json`, the recorded outputs in `excerpts.json` and the files of
// the handover example. Run `node site/generate.mjs` after changing any of them, and
// commit the result. Nothing is generated when the page is deployed.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A recorded command as a terminal shows it. Where the exit code is the answer, it is shown. */
function terminal({ command, output, exit, cut }, showExit = false) {
  const lines = [`<i>$</i> ${escape(command)}`, escape(output)];
  if (cut) lines.push('<em>…</em>');
  if (showExit) lines.push(`<em>exit code ${exit}</em>`);
  return lines.join('\n');
}

/** The part of `text` from `start` up to `end`, or to its end. */
function part(text, start, end) {
  const from = text.indexOf(start);
  const to = end === undefined ? text.length : text.indexOf(end, from);
  if (from === -1 || to === -1) throw new Error(`the handover example no longer holds "${start}"`);
  return escape(text.slice(from, to).trim());
}

/** The page as HTML, for these settings. */
export function render(settings = JSON.parse(read('settings.json'))) {
  const { command, repository, address, announced } = settings;
  const recorded = JSON.parse(read('excerpts.json'));
  // The outputs hold the command name they were recorded with; the page shows the one in the settings.
  const named = (text) => text.replace(/\b(?:openintend|ivk)(?= (?:--|[a-z]))/g, command);
  const shown = Object.fromEntries(
    Object.entries(recorded).map(([key, e]) => [key, { ...e, command: named(e.command), output: named(e.output) }]),
  );
  const passed = /\d+ of \d+ checks passed/.exec(shown.pass.output);
  if (!passed) throw new Error('the recorded passing run does not say how many checks passed');
  const values = {
    command,
    repository,
    address,
    folder: repository.split('/').at(-1),
    noindex: announced ? '' : '<meta name="robots" content="noindex">\n',
    'note-to-editors': '<!-- Written by site/generate.mjs from site/page.html. Edit that file, not this one. -->',
    intent: part(read('../examples/handover/drafts/intent.md'), '## Outcomes'),
    spec: part(read('../examples/handover/drafts/spec-first.md'), '#### Scenario:', '## Constraint Checks'),
    note: escape(shown.note.output),
    passed: passed[0],
    red: terminal(shown.red),
    fail: terminal(shown.fail),
    continue: terminal(shown.continue, true),
    block: terminal(shown.block),
    pass: terminal(shown.pass),
    archive: terminal(shown.archive),
    stop: terminal(shown.stop, true),
    verdict: terminal(shown.verdict),
    ledger: escape(shown.ledger.output),
  };
  return read('page.html').replace(/\{\{([a-z-]+)\}\}/g, (_, name) => {
    if (values[name] === undefined) throw new Error(`page.html names an unknown value: ${name}`);
    return values[name];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('public/index.html', import.meta.url), render());
  console.log('wrote site/public/index.html');
}
