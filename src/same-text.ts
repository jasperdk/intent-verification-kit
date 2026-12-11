const meaningfulLines = (text: string) =>
  text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line !== '');

/** Equal after dropping trailing whitespace on each line and all blank lines. */
export function sameText(a: string, b: string): boolean {
  const left = meaningfulLines(a);
  const right = meaningfulLines(b);
  return left.length === right.length && left.every((line, i) => line === right[i]);
}
