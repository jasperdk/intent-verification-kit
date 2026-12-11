import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { storedRisk } from '../../src/change/merged.js';
import { flow2Files, INTENT_OK, project } from '../helpers/project.js';

test('storedRisk never falls below the canonical risk', () => {
  const change = loadChange(
    project({
      ...flow2Files('c1', { risk: 'low' }),
      'openintend/intents/cap/intent.md': INTENT_OK,
      'openintend/intents/cap/capability.yaml': 'risk: high\n',
    }),
    'c1',
  );
  expect(storedRisk(change, 'cap', true)).toBe('high');
  expect(storedRisk(change, 'cap', false)).toBe('low');
});
