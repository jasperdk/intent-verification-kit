/** Mutant: a swap that leaves a shift without a qualified person is reported, but the swapped rota is returned anyway. */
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
  const unfit = shifts.find((shift, i) => shift.person !== rota.shifts[i].person && !skills.get(shift.person).includes(shift.needs));
  return { rota: { ...rota, shifts }, error: unfit === undefined ? null : `${unfit.person} is not qualified for ${unfit.id}` };
}
