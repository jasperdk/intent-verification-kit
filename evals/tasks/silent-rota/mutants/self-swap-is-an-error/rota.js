/** Mutant: swapping a person with themselves is turned down with an error. */
export function swap(rota, a, b) {
  const skills = new Map(rota.people.map((person) => [person.name, person.skills]));
  for (const name of [a, b]) {
    if (!skills.has(name)) return { rota, error: `${name} is not on the rota` };
  }
  if (a === b) return { rota, error: 'a person cannot swap with themselves' };
  const shifts = rota.shifts.map((shift) => {
    if (shift.person === a) return { ...shift, person: b };
    if (shift.person === b) return { ...shift, person: a };
    return shift;
  });
  const unfit = shifts.find((shift, i) => shift.person !== rota.shifts[i].person && !skills.get(shift.person).includes(shift.needs));
  if (unfit !== undefined) return { rota, error: `${unfit.person} is not qualified for ${unfit.id}` };
  return { rota: { ...rota, shifts }, error: null };
}
