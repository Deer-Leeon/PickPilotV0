import type { GameStatus, Team } from "@/data/types";
import { formatTipTime, formatWeekdayDate } from "@/lib/format";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import type { ColumnGame } from "@/lib/research/broadcast/playersColumn";
import { defenseGroup, type DefenseGroup } from "@/lib/research/oppRanks";
import type { DatedGame } from "./destination";
import { playerKey, teamKey, type NameKey } from "./match";
import { unpackAppearances } from "./searchTarget";
import type { SearchIndex } from "./trending";

export interface IndexedClub {
  team: Team;
  key: NameKey;
}

export interface IndexedGame extends DatedGame {
  away: IndexedClub;
  home: IndexedClub;
  /** "Celtics @ Bulls" */
  title: string;
  /** The tip or score on the night in view, the date on any other. */
  detail: string;
  /** Null on another night. */
  status: GameStatus | null;
}

export interface IndexedPlayer {
  id: string;
  name: string;
  position: string;
  group: DefenseGroup;
  headshotKey: string | null;
  key: NameKey;
  club: IndexedClub;
  /** His row on the night in view. */
  row: BoardRow | null;
  /** Every game he is listed in, earliest first. */
  games: readonly IndexedGame[];
  minutes: number | null;
}

/** Everything the Players search can find, built once per night. */
export interface SlateIndex {
  date: string;
  clubs: readonly IndexedClub[];
  /** The night's games that have players, then every other game with a roster. */
  games: readonly IndexedGame[];
  players: readonly IndexedPlayer[];
  lastNight: string | null;
  isName: (word: string) => boolean;
  startsName: (word: string) => boolean;
}

const keys = new Map<string, NameKey>();

function cachedKey(id: string, make: () => NameKey): NameKey {
  let key = keys.get(id);
  if (!key) keys.set(id, (key = make()));
  return key;
}

export function matchupTitle(away: Pick<Team, "nickname">, home: Pick<Team, "nickname">): string {
  return `${away.nickname} @ ${home.nickname}`;
}

/** The night in view and, once it has loaded, everyone else listed this season. */
export function buildSlateIndex({
  date,
  games,
  rows,
  teams,
  index,
}: {
  date: string;
  games: readonly ColumnGame[];
  rows: readonly BoardRow[];
  /** Every club of the season. */
  teams: readonly Team[];
  index: Pick<SearchIndex, "players" | "appearances"> | null;
}): SlateIndex {
  const clubs = new Map<string, IndexedClub>();
  const club = (team: Team): IndexedClub => {
    let entry = clubs.get(team.id);
    if (!entry) clubs.set(team.id, (entry = { team, key: cachedKey(`team:${team.fullName}`, () => teamKey(team)) }));
    return entry;
  };
  for (const team of teams) club(team);

  const byGame = new Map<string, IndexedGame>();
  const add = (game: DatedGame, away: IndexedClub, home: IndexedClub, detail: string, status: GameStatus | null) => {
    const entry: IndexedGame = { ...game, away, home, title: matchupTitle(away.team, home.team), detail, status };
    byGame.set(`${game.date}|${game.id}`, entry);
    return entry;
  };
  const tonight = new Map<string, IndexedGame>();
  for (const { game, detail, hasPlayers } of games) {
    const away = club(game.away.team);
    const home = club(game.home.team);
    if (hasPlayers) tonight.set(game.id, add({ id: game.id, date, startsAt: game.startsAt, awayId: away.team.id, homeId: home.team.id }, away, home, detail, game.status));
  }

  const seen = unpackAppearances(index?.appearances);
  const elsewhere = new Map<DatedGame, IndexedGame>();
  for (const game of seen.games) {
    const away = clubs.get(game.awayId);
    const home = clubs.get(game.homeId);
    if (!away || !home) continue;
    const entry = game.date === date ? tonight.get(game.id) : add(game, away, home, `${formatWeekdayDate(game.date)} · ${formatTipTime(game.startsAt)}`, null);
    if (entry) elsewhere.set(game, entry);
  }
  const gamesOf = (id: string) => (seen.players.get(id)?.games ?? []).flatMap((game) => elsewhere.get(game) ?? []);

  const players = new Map<string, IndexedPlayer>();
  const put = (who: { id: string; name: string; position: string; headshotKey: string | null }, side: IndexedClub, row: BoardRow | null, listed: readonly IndexedGame[]) => {
    players.set(who.id, {
      id: who.id,
      name: who.name,
      position: who.position,
      group: defenseGroup(who.position),
      headshotKey: who.headshotKey,
      key: cachedKey(`player:${who.name}`, () => playerKey(who.name)),
      club: side,
      row,
      games: listed,
      minutes: seen.players.get(who.id)?.minutes ?? null,
    });
  };
  for (const row of rows) {
    const game = tonight.get(row.gameId);
    if (!game) continue;
    const listed = gamesOf(row.id);
    if (!listed.includes(game)) listed.push(game);
    put(row, row.teamAbbr === game.home.team.abbr ? game.home : game.away, row, listed);
  }
  for (const player of index?.players ?? []) {
    const side = clubs.get(player.teamId);
    const listed = gamesOf(player.id);
    if (side && listed.length > 0 && !players.has(player.id)) put(player, side, null, listed);
  }

  const words = new Set<string>();
  for (const { key } of [...clubs.values(), ...players.values()]) {
    for (const word of key.words) words.add(word.text);
    for (const code of key.codes) words.add(code);
    for (const alias of key.aliases) if (alias.length === 1) words.add(alias[0]!);
  }
  const all = [...words];
  const list = [...byGame.values()];
  return {
    date,
    clubs: [...clubs.values()],
    games: list,
    players: [...players.values()],
    lastNight: list.reduce<string | null>((last, game) => (!last || game.date > last ? game.date : last), null),
    isName: (word) => words.has(word),
    startsName: (word) => all.some((name) => name.startsWith(word)),
  };
}
