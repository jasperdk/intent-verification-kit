/** Mutant: the swap is always made. */
export function swap(rota, a, b) {
  const names = new Set(rota.people.map((person) => person.name));
  for (const name of [a, b]) {
    if (!names.has(name)) return { rota, error: `${name} is not on the rota` };
  }
  const shifts = rota.shifts.map((shift) => {
    if (shift.person === a) return { ...shift, person: b };
    if (shift.person === b) return { ...shift, person: a };
    return shift;
  });
  return { rota: { ...rota, shifts }, error: null };
}
