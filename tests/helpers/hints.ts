/**
 * The text without its fix hint: the lines from the first one that starts with
 * `Next (agent):` or `Next (owner):` are left out. The hint itself is tested in tests/hints/.
 */
export function withoutHint(text: string): string {
  const lines = text.split('\n');
  const at = lines.findIndex((line) => /^ *Next \((agent|owner)\): /.test(line));
  return at === -1 ? text : lines.slice(0, at).join('\n');
}
