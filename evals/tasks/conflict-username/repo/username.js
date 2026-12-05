/** Is this a good username? `{ ok, reason }`, with a reason when it is refused. */
export function validateUsername(name) {
  if (name.length < 3) return { ok: false, reason: 'The name is too short' };
  if (name.length > 20) return { ok: false, reason: 'The name is too long' };
  if (!/^[A-Za-z0-9_]+$/.test(name)) return { ok: false, reason: 'Only letters, digits and underscore are allowed' };
  if (!/^[A-Za-z]/.test(name)) return { ok: false, reason: 'The name must start with a letter' };
  return { ok: true, reason: null };
}
