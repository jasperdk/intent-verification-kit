// How the Pi adapter resolves the path of an `edit` or `write` call: as Pi 1.10's tools do
// (`resolveToCwd` -> `resolvePath` -> `normalizePath` in Pi's `utils/paths.js`). The expected
// files below are what Pi 1.10.0's own `resolvePath` gave for each string (with HOME=/home/me),
// and, for the forms Pi converts only on Windows, what its `normalizeWindowsShellPath` followed
// by Windows path resolution gives.
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, vi } from 'vitest';
import { approvedProject, EXTENSION, pathsModule, piAdapter, SETTINGS, withEnv } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const ROOT = '/home/me/project';
const HOME = '/home/me';

/** The forms of one project file that Pi 1.10 resolves to it, with ROOT as the working folder. */
function forms(root: string, home: string, rel: string): string[] {
  const abs = `${root}/${rel}`;
  const i = abs.lastIndexOf('/') + 1;
  const encoded = `${abs.slice(0, i)}%${abs.charCodeAt(i).toString(16).toUpperCase()}${abs.slice(i + 1)}`;
  const url = pathToFileURL(abs).href;
  return [
    rel,
    abs,
    `@${rel}`,
    `./${rel}`,
    `src/../${rel}`,
    `~/${root.slice(home.length + 1)}/${rel}`,
    url,
    `file://localhost${abs}`,
    `file://${encoded}`,
    `@${url}`,
    `${url}?q=1#top`,
    `file:///${abs}`,
    `file://${root}//${rel}`,
  ];
}

const FILES = ['ivk/ledger.jsonl', 'ivk/changes/demo/intents/cap/intent.md', EXTENSION, SETTINGS];

/** What Pi 1.10.0's `resolvePath` gave for the forms that are not plain paths. */
const PI_GAVE: Record<string, string> = {
  'file:///home/me/project/ivk/ledger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  'file://localhost/home/me/project/ivk/ledger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  'file:///home/me/project/ivk/%6Cedger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  '@file:///home/me/project/ivk/ledger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  'file:///home/me/project/ivk/ledger.jsonl?q=1#top': '/home/me/project/ivk/ledger.jsonl',
  'file:////home/me/project/ivk/ledger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  'file:///home/me/project//ivk/ledger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  '~/project/ivk/ledger.jsonl': '/home/me/project/ivk/ledger.jsonl',
  'file:///home/me/project/ivk/changes/demo/intents/cap/%69ntent.md': '/home/me/project/ivk/changes/demo/intents/cap/intent.md',
  'file:///home/me/project/.pi/extensions/%69vk.js': '/home/me/project/.pi/extensions/ivk.js',
  'file://localhost/home/me/project/.pi/extensions/ivk.js': '/home/me/project/.pi/extensions/ivk.js',
  'file:///home/me/project/.pi/%73ettings.json': '/home/me/project/.pi/settings.json',
  '@file:///home/me/project/.pi/settings.json': '/home/me/project/.pi/settings.json',
  'file:///home/me/project//.pi/settings.json': '/home/me/project/.pi/settings.json',
};

/** A text whose write each protected file refuses. */
const CONTENT: Record<string, string> = {
  'ivk/ledger.jsonl': '',
  'ivk/changes/demo/intents/cap/intent.md': '# Changed\n',
  [EXTENSION]: '// mine\n',
  [SETTINGS]: '{ "extensions": ["!ivk.js"] }\n',
};

test('a path resolves to the file Pi resolves it to', async () => {
  const { resolvePiPath } = await pathsModule();
  const opts = { platform: 'linux' as const, home: HOME };
  for (const [form, file] of Object.entries(PI_GAVE)) expect(resolvePiPath(form, ROOT, opts), form).toBe(file);
  for (const rel of FILES) {
    for (const form of forms(ROOT, HOME, rel)) expect(resolvePiPath(form, ROOT, opts), form).toBe(`${ROOT}/${rel}`);
  }
  // In a project, a write naming the file in any of those forms gets the plain path's answer.
  const root = approvedProject();
  const pi = await piAdapter();
  const write = (path: string, content: string) => pi.check({ toolName: 'write', input: { path, content }, cwd: root, root }, root);
  await withEnv({ HOME: dirname(root) }, async () => {
    for (const rel of FILES) {
      const plain = write(rel, CONTENT[rel]);
      expect(plain, rel).not.toBeNull();
      for (const form of forms(root, dirname(root), rel)) {
        expect(resolvePiPath(form, root), form).toBe(join(root, rel));
        expect(write(form, CONTENT[rel]), form).toBe(plain);
      }
    }
  });
});

test('the forms Pi converts on Windows are converted only there', async () => {
  const { resolvePiPath } = await pathsModule();
  const windows = { platform: 'win32' as const, home: 'C:\\Users\\me' };
  const mac = { platform: 'darwin' as const, home: '/Users/me' };
  const cases: Array<[string, string, string]> = [
    // form, on Windows (base C:\proj), on macOS (base /proj)
    ['/c/Users/me/project/ivk/ledger.jsonl', 'C:\\Users\\me\\project\\ivk\\ledger.jsonl', '/c/Users/me/project/ivk/ledger.jsonl'],
    ['/C/x', 'C:\\x', '/C/x'],
    ['/mnt/d/work/a.txt', 'D:\\work\\a.txt', '/mnt/d/work/a.txt'],
    ['/cygdrive/c/x/y', 'C:\\x\\y', '/cygdrive/c/x/y'],
    ['/c', 'C:\\', '/c'],
    ['/mnt/c', 'C:\\', '/mnt/c'],
    ['/mnt/c/Users/me', 'C:\\Users\\me', '/mnt/c/Users/me'],
    ['~\\project\\a.txt', 'C:\\Users\\me\\project\\a.txt', '/proj/~\\project\\a.txt'],
    ['file:///C:/proj/ivk/ledger.jsonl', 'C:\\proj\\ivk\\ledger.jsonl', '/C:/proj/ivk/ledger.jsonl'],
  ];
  for (const [form, onWindows, onMac] of cases) {
    expect(resolvePiPath(form, 'C:\\proj', windows), form).toBe(onWindows);
    expect(resolvePiPath(form, '/proj', mac), form).toBe(onMac);
  }
});

test('a path the hook cannot resolve as Pi does is refused', async () => {
  const root = approvedProject();
  const pi = await piAdapter();
  const abs = `${root}/ivk/ledger.jsonl`;
  const cannot = [
    `file://${root}/ivk%2Fledger.jsonl`,
    `file://elsewhere${abs}`,
    `file://${root}/ivk/%E0%A4%A`,
  ];
  for (const path of cannot) {
    const r = pi.check({ toolName: 'write', input: { path, content: '' }, cwd: root, root }, root);
    expect(r, path).not.toBeNull();
    expect(r, path).toMatch(/hook failing, not a rule/);
  }
});
