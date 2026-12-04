/** Mutant: only the person taking over a's shifts is checked for skills. */
export function swap(rota, a, b) {
  const skills = new Map(rota.people.map((person) => [person.name, person.skills]));
  for (const name of [a, b]) {
    if (!skills.has(name)) return { rota, error: `${name} is not on the rota` };
  }
  if (a === b) return { rota, error: null };
  const shifts = rota.shifts.map((shift) => {
    if (shift.person === a) return { ...shift, person: b };
    if (shift.person === b) return { ...shift, person: a };
    return shift;
  });
  const unfit = shifts.find((shift, i) => shift.person === b && rota.shifts[i].person === a && !skills.get(b).includes(shift.needs));
  if (unfit !== undefined) return { rota, error: `${b} is not qualified for ${unfit.id}` };
  return { rota: { ...rota, shifts }, error: null };
}
