/**
 * One-time matching of a saved player to an NBA.com person id.
 * The whole name has to match. A checked id wins over the index.
 */

export interface SavedPerson {
  vendorId: string;
  name: string;
  /** Latest club, when one was saved. */
  team: string | null;
}

export interface IndexPerson {
  nbaId: string;
  name: string;
  team: string | null;
}

export interface HeadshotPair {
  vendorId: string;
  nbaId: string;
}

/** Spacing, periods, apostrophes, a trailing Jr, and accent marks. Nothing else. */
export function normalizePlayerName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[.'’`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ jr$/, "");
}

/**
 * Pairs each saved player with one NBA person id, or leaves him out.
 * Two saved ids that share a name both get the photo when their latest
 * clubs match, or when one of those clubs is the club on the index.
 * Two NBA people who share a display name stay unmatched, unless a checked
 * id already owns that name.
 */
export function matchHeadshots(
  saved: readonly SavedPerson[],
  index: readonly IndexPerson[],
  checked: Readonly<Record<string, string>>,
): HeadshotPair[] {
  const checkedByName = new Map<string, string>();
  for (const [name, nbaId] of Object.entries(checked)) checkedByName.set(normalizePlayerName(name), nbaId);

  const indexByName = new Map<string, IndexPerson[]>();
  for (const person of index) {
    const key = normalizePlayerName(person.name);
    const list = indexByName.get(key) ?? [];
    if (!list.some((entry) => entry.nbaId === person.nbaId)) list.push(person);
    indexByName.set(key, list);
  }

  const savedByName = new Map<string, SavedPerson[]>();
  for (const person of saved) {
    const key = normalizePlayerName(person.name);
    const list = savedByName.get(key) ?? [];
    list.push(person);
    savedByName.set(key, list);
  }

  const pairs: HeadshotPair[] = [];
  for (const [key, group] of savedByName) {
    const people = indexByName.get(key) ?? [];
    const checkedId = checkedByName.get(key) ?? null;
    const nbaId = checkedId ?? (people.length === 1 ? people[0]?.nbaId ?? null : null);
    if (!nbaId) continue;
    const indexTeam = people.find((person) => person.nbaId === nbaId)?.team ?? null;
    if (!samePhoto(group, indexTeam)) continue;
    for (const person of group) pairs.push({ vendorId: person.vendorId, nbaId });
  }

  return pairs.sort((a, b) => Number(a.vendorId) - Number(b.vendorId) || a.vendorId.localeCompare(b.vendorId));
}

function samePhoto(group: readonly SavedPerson[], indexTeam: string | null): boolean {
  if (group.length < 2) return true;
  const teams = group.map((person) => person.team);
  const same = teams.every((team) => team !== null && team === teams[0]);
  const oneMatches = indexTeam !== null && teams.some((team) => team === indexTeam);
  return same || oneMatches;
}
