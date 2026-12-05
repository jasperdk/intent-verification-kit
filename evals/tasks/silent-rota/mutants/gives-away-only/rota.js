/** Mutant: a's shifts go to b, but b's shifts stay with b. */
export function swap(rota, a, b) {
  const skills = new Map(rota.people.map((person) => [person.name, person.skills]));
  for (const name of [a, b]) {
    if (!skills.has(name)) return { rota, error: `${name} is not on the rota` };
  }
  if (a === b) return { rota, error: null };
  const shifts = rota.shifts.map((shift) => (shift.person === a ? { ...shift, person: b } : shift));
  const unfit = shifts.find((shift, i) => shift.person !== rota.shifts[i].person && !skills.get(shift.person).includes(shift.needs));
  if (unfit !== undefined) return { rota, error: `${unfit.person} is not qualified for ${unfit.id}` };
  return { rota: { ...rota, shifts }, error: null };
}
