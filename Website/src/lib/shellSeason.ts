import type { Game, GameTeam, ShellGame, SlateDate, Team } from "@/data/types";

/**
 * A season's games as the frame needs them: who plays, and when. Each club is
 * written once, and a game is its two club ids and its tip, in schedule order.
 */
export interface ShellSeason {
  teams: Team[];
  nights: { date: string; games: [awayId: string, homeId: string, startsAt: string][] }[];
}

interface SeasonGame {
  date: string;
  startsAt: string;
  away: { team: Team };
  home: { team: Team };
}

export function packShellSeason(games: readonly SeasonGame[]): ShellSeason {
  const teams = new Map<string, Team>();
  const nights = new Map<string, ShellSeason["nights"][number]>();
  for (const game of games) {
    teams.set(game.away.team.id, game.away.team);
    teams.set(game.home.team.id, game.home.team);
    const night = nights.get(game.date) ?? { date: game.date, games: [] };
    night.games.push([game.away.team.id, game.home.team.id, game.startsAt]);
    nights.set(game.date, night);
  }
  return { teams: [...teams.values()], nights: [...nights.values()] };
}

export function shellGames(season: ShellSeason): ShellGame[] {
  const teams = new Map(season.teams.map((team) => [team.id, team]));
  return season.nights.flatMap((night) =>
    night.games.flatMap(([awayId, homeId, startsAt]) => {
      const away = teams.get(awayId);
      const home = teams.get(homeId);
      return away && home ? [{ id: `${awayId}-${homeId}`, date: night.date, startsAt, away: { team: away }, home: { team: home } }] : [];
    }),
  );
}

type PackedSide = Omit<GameTeam, "team"> & { team: string };

/** Full games with each club written once. */
export interface PackedGames {
  teams: Team[];
  games: (Omit<Game, "away" | "home"> & { away: PackedSide; home: PackedSide })[];
}

export function packGames(games: readonly Game[]): PackedGames {
  const teams = new Map<string, Team>();
  const side = (entry: GameTeam): PackedSide => {
    teams.set(entry.team.id, entry.team);
    return { ...entry, team: entry.team.id };
  };
  const packed = games.map((game) => ({ ...game, away: side(game.away), home: side(game.home) }));
  return { teams: [...teams.values()], games: packed };
}

/** The games again, with every game of a club pointing at one team object. */
export function unpackGames(packed: PackedGames): Game[] {
  const teams = new Map(packed.teams.map((team) => [team.id, team]));
  return packed.games.flatMap((game) => {
    const away = teams.get(game.away.team);
    const home = teams.get(game.home.team);
    return away && home ? [{ ...game, away: { ...game.away, team: away }, home: { ...game.home, team: home } }] : [];
  });
}

/**
 * Nights that have games. The pages open on `today` when it has games,
 * otherwise the next night that does. Only a today that has games is live.
 */
export function slateDatesFor(nights: readonly { date: string; gameCount: number }[], today: string): SlateDate[] {
  const sorted = [...nights].sort((a, b) => a.date.localeCompare(b.date));
  const current = sorted.find((night) => night.date >= today)?.date ?? sorted.at(-1)?.date ?? today;
  return sorted.map(({ date, gameCount }) => ({ date, isToday: date === current, live: date === today, gameCount }));
}
