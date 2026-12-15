import { expect, test } from 'vitest';
import { settingsModule } from './helpers.js';

const settings = (extensions: unknown) => `${JSON.stringify({ extensions })}\n`;

test('the settings that turn the extension off', async () => {
  const { turnedOff } = await settingsModule();
  const root = '/home/me/project';
  const off = [
    settings(['!ivk.js']),
    settings(['!extensions/*.js']),
    settings(['!**/*']),
    settings(['!{ivk,x}.js']),
    settings(['!ivk.[jt]s']),
    settings(['-extensions/ivk.js']),
    settings(['-./extensions/ivk.js']),
    settings([`!${root}/.pi/extensions/ivk.js`]),
    '{ "extensions": [',
  ];
  const on = [
    settings(['!*', '+extensions/ivk.js']),
    settings(['!other.js']),
    settings(['../tools/mine.ts']),
    '{ "packages": [] }\n',
    settings('not a list'),
    null,
  ];
  for (const text of off) expect(turnedOff(text, root), String(text)).toBe(true);
  for (const text of on) expect(turnedOff(text, root), String(text)).toBe(false);
});
