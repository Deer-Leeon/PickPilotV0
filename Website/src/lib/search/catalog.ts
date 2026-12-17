/** A player the search can open. His team is the club he was last with. */
export interface SearchPlayer {
  id: string;
  name: string;
  teamId: string;
  position: string;
  headshotKey: string | null;
}

/** A club the search can open, with the record the date menu already counted. */
export interface SearchTeam {
  id: string;
  abbr: string;
  city: string;
  nickname: string;
  fullName: string;
  logoKey: string | null;
  wins: number;
  losses: number;
}

/** One row in the box. */
export interface SearchHit {
  kind: "player" | "team";
  id: string;
  name: string;
  /** The line under the name: a record, or a club and a position. */
  detail: string;
  teamId: string;
  headshotKey: string | null;
  logoKey: string | null;
  abbr: string;
}

interface Entry extends SearchHit {
  words: string[];
  initials: string;
}

/** Short names people type that the club's own name does not contain. */
const ALIASES: Readonly<Record<string, readonly string[]>> = {
  "76ers": ["sixers"],
  cavaliers: ["cavs"],
  mavericks: ["mavs"],
  timberwolves: ["wolves"],
};

const LIMIT = 8;

/** Letters and digits only, lower case, accents dropped. */
export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function wordsOf(value: string): string[] {
  const folded = fold(value);
  return folded ? folded.split(" ") : [];
}

function initialsOf(words: readonly string[]): string {
  return words.map((word) => word[0] ?? "").join("");
}

/** One change or none. Anything further is a miss, so a short query cannot land on a distant name. */
function edits(left: string, right: string): number {
  if (left === right) return 0;
  const gap = left.length - right.length;
  if (gap > 1 || gap < -1) return 2;
  let i = 0;
  let j = 0;
  let used = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      i += 1;
      j += 1;
      continue;
    }
    used += 1;
    if (used > 1) return 2;
    if (left.length > right.length) i += 1;
    else if (right.length > left.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  if (i < left.length || j < right.length) used += 1;
  return used;
}

function tokenScore(token: string, entry: Entry): number | null {
  let best = token.length >= 2 && entry.initials === token ? 140 : 0;
  for (const word of entry.words) {
    if (word === token) best = Math.max(best, 200);
    else if (word.startsWith(token)) best = Math.max(best, 120);
    else if (token.length >= 4 && edits(word, token) === 1) best = Math.max(best, 70);
  }
  if (best > 0) return best;
  const folded = entry.words.join(" ");
  if (token.length >= 3 && folded.includes(token)) return 60;
  return null;
}

function score(query: string, entry: Entry): number | null {
  const tokens = wordsOf(query);
  if (tokens.length === 0) return null;
  let total = 0;
  for (const token of tokens) {
    const hit = tokenScore(token, entry);
    if (hit === null) return null;
    total += hit;
  }
  return total;
}

/** Players and clubs, ready to match. A player whose club is not in the list is left out. */
export function buildCatalog(players: readonly SearchPlayer[], teams: readonly SearchTeam[]): SearchHit[] {
  const byTeam = new Map(teams.map((team) => [team.id, team]));
  const entries: Entry[] = [];
  for (const team of teams) {
    const alias = ALIASES[fold(team.nickname)] ?? [];
    const words = [...wordsOf(`${team.city} ${team.nickname} ${team.abbr}`), ...alias];
    const record = team.wins + team.losses > 0 ? `${team.wins}-${team.losses}` : "";
    entries.push({
      kind: "team",
      id: team.id,
      name: team.fullName,
      detail: record,
      teamId: team.id,
      headshotKey: null,
      logoKey: team.logoKey,
      abbr: team.abbr,
      words,
      initials: initialsOf(wordsOf(`${team.city} ${team.nickname}`)),
    });
  }
  for (const player of players) {
    const team = byTeam.get(player.teamId);
    if (!team) continue;
    const words = [...wordsOf(player.name), ...wordsOf(team.abbr), ...wordsOf(team.nickname), ...wordsOf(team.city)];
    const position = player.position.trim();
    entries.push({
      kind: "player",
      id: player.id,
      name: player.name,
      detail: position ? `${team.abbr} · ${position}` : team.abbr,
      teamId: team.id,
      headshotKey: player.headshotKey,
      logoKey: null,
      abbr: team.abbr,
      words,
      initials: initialsOf(wordsOf(player.name)),
    });
  }
  return entries;
}

/** The closest clubs and players, clubs first when the match is as strong. At most eight. */
export function searchCatalog(catalog: readonly SearchHit[], query: string): SearchHit[] {
  const entries = catalog as readonly Entry[];
  return entries
    .flatMap((entry) => {
      const ranked = score(query, entry);
      return ranked === null ? [] : [{ entry, ranked }];
    })
    .sort((a, b) => b.ranked - a.ranked || Number(a.entry.kind === "player") - Number(b.entry.kind === "player") || a.entry.name.localeCompare(b.entry.name))
    .slice(0, LIMIT)
    .map(({ entry }) => entry);
}
