import { fitAll, fitName, fitter, playerKey, teamKey, type Fitter, type NameKey } from "./match";
import { fold } from "./normalize";

export { fold };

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
  key: NameKey;
  /** The club's name, for a player. */
  club: NameKey | null;
}

const LIMIT = 8;
/** A player found through his club ranks under one found by his own name. */
const THROUGH_CLUB = 0.7;

function score(tokens: readonly string[], fits: readonly Fitter[], entry: Entry): number | null {
  const own = fitAll(entry.key, tokens, fits);
  if (own) return own.score;
  if (!entry.club) return null;
  const club = fitAll(entry.club, tokens, fits);
  if (club) return club.score * THROUGH_CLUB;
  let total = 0;
  for (let index = 0; index < tokens.length; index++) {
    const mine = fitName(entry.key, tokens[index]!, fits[index]!);
    const theirs = mine ? null : fitName(entry.club, tokens[index]!, fits[index]!);
    if (!mine && !theirs) return null;
    total += mine ? mine.score : theirs!.score * THROUGH_CLUB;
  }
  return total / tokens.length;
}

/** Players and clubs, ready to match. A player whose club is not in the list is left out. */
export function buildCatalog(players: readonly SearchPlayer[], teams: readonly SearchTeam[]): SearchHit[] {
  const byTeam = new Map(teams.map((team) => [team.id, team]));
  const entries: Entry[] = [];
  const clubs = new Map<string, NameKey>();
  for (const team of teams) {
    const key = teamKey(team);
    clubs.set(team.id, key);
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
      key,
      club: null,
    });
  }
  for (const player of players) {
    const team = byTeam.get(player.teamId);
    if (!team) continue;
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
      key: playerKey(player.name),
      club: clubs.get(team.id) ?? null,
    });
  }
  return entries;
}

/** The closest clubs and players, clubs first when the match is as strong. At most eight. */
export function searchCatalog(catalog: readonly SearchHit[], query: string): SearchHit[] {
  const entries = catalog as readonly Entry[];
  const folded = fold(query.replace(/[.'’`]/g, ""));
  if (!folded) return [];
  const tokens = folded.split(" ");
  const fits = tokens.map(fitter);
  return entries
    .flatMap((entry) => {
      const ranked = score(tokens, fits, entry);
      return ranked === null ? [] : [{ entry, ranked }];
    })
    .sort((a, b) => b.ranked - a.ranked || Number(a.entry.kind === "player") - Number(b.entry.kind === "player") || a.entry.name.localeCompare(b.entry.name))
    .slice(0, LIMIT)
    .map(({ entry }) => entry);
}
