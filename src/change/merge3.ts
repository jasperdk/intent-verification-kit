/** An archive's edit as carried: the words it removed and the words it put in their place. */
export interface CarriedWords {
  removed: string;
  added: string;
}

/** Not built yet: carries nothing. */
export function carryEdits(_base: string, ours: string, _theirs: string): { text: string; edits: CarriedWords[] } | null {
  return { text: ours, edits: [] };
}
