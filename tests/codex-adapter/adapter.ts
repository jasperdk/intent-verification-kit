/**
 * The Codex adapter, loaded so that a test file still loads while the adapter is not
 * built: each test then fails on its own (red before green), instead of the whole file.
 */
type Codex = typeof import('../../adapters/codex/index.mjs');
type Patch = typeof import('../../adapters/codex/patch.mjs');

/** Stands in for a module that is not there: every name throws when used. */
function missing<T>(path: string): T {
  return new Proxy(
    {},
    {
      get: (_, key) => {
        if (key === 'then') return undefined;
        throw new Error(`${path} is not built: ${String(key)}`);
      },
    },
  ) as T;
}

export const codex: Codex = await import('../../adapters/codex/index.mjs').catch(() => missing<Codex>('adapters/codex/index.mjs'));
export const patch: Patch = await import('../../adapters/codex/patch.mjs').catch(() => missing<Patch>('adapters/codex/patch.mjs'));
