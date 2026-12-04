/**
 * A clock for generated tests: each call is one second after the last, from a fixed
 * start, so no generated case depends on when it runs.
 */
export function countingClock(start: Date = new Date('2026-01-01T00:00:00.000Z')): () => Date {
  let calls = 0;
  return () => new Date(start.getTime() + 1000 * calls++);
}
