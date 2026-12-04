/** Mutant: the shifts of the rota that was passed in are changed in place. */
export function swap(rota, a, b) {
  const skills = new Map(rota.people.map((person) => [person.name, person.skills]));
  for (const name of [a, b]) {
    if (!skills.has(name)) return { rota, error: `${name} is not on the rota` };
  }
  if (a === b) return { rota, error: null };
  const moved = [];
  for (const shift of rota.shifts) {
    if (shift.person === a || shift.person === b) moved.push([shift, shift.person === a ? b : a]);
  }
  const unfit = moved.find(([shift, to]) => !skills.get(to).includes(shift.needs));
  if (unfit !== undefined) return { rota, error: `${unfit[1]} is not qualified for ${unfit[0].id}` };
  for (const [shift, to] of moved) shift.person = to;
  return { rota, error: null };
}
