import type { Game, NightMatchup, GameRoster, GameRosters, InjuryReportEntry, OppRanks, Player, PlayerGameLogEntry, PlayerResearch, BoardPlayer, Team } from "./types";
import type { SeasonBoardCard } from "./repository";

const NO_INJURIES: InjuryReportEntry[] = [];

/**
 * After `"use cache"` the season board comes back with a fresh copy of every
 * team and every injury list. React Flight then writes those copies into the
 * page once per game. Pointing each club at one team and one injury list
 * lets the payload name them once.
 */
export function shareSeasonCards(cards: readonly SeasonBoardCard[]): SeasonBoardCard[] {
  const teams = new Map<string, Team>();
  const injuries = new Map<string, InjuryReportEntry[]>();
  return cards.map((card) => {
    const game = shareOneGame(card.game, teams);
    return {
      // The board shows the posted line. The opening line is only read on Matchup.
      game: { ...game, openMarkets: undefined },
      awayInjuries: shareInjuries(card.game.away.team.id, card.awayInjuries, injuries),
      homeInjuries: shareInjuries(card.game.home.team.id, card.homeInjuries, injuries),
    };
  });
}

/**
 * One night's research, with each club, game, player and roster named once.
 * The cache stores a copy on every player, and the chart still reads his own log.
 */
export function sharePlayerNight<T extends { games: Game[]; matchups: NightMatchup[]; research: PlayerResearch[] }>(night: T): T {
  const teams = new Map<string, Team>();
  const games = new Map<string, Game>();
  const people = new Map<string, Player>();
  const rosters = new Map<string, GameRosters<BoardPlayer>>();
  const injuries = new Map<string, InjuryReportEntry[]>();

  const gameOf = (game: Game) => {
    const key = `${game.date}|${game.id}`;
    const hit = games.get(key);
    if (hit) return hit;
    const next = shareOneGame(game, teams);
    games.set(key, next);
    return next;
  };
  const playerOf = (player: Player) => {
    const hit = people.get(player.id);
    if (hit) return hit;
    people.set(player.id, player);
    return player;
  };
  const sideOf = (side: GameRoster<BoardPlayer>): GameRoster<BoardPlayer> => ({
    team: shareTeam(side.team, teams),
    starters: side.starters.map(rotationOf),
    bench: side.bench.map(rotationOf),
    injuries: shareInjuries(side.team.id, side.injuries, injuries),
  });
  const rotationOf = (entry: BoardPlayer): BoardPlayer => ({ ...entry, player: playerOf(entry.player) });
  const rostersOf = (value: GameRosters<BoardPlayer>): GameRosters<BoardPlayer> => {
    const hit = rosters.get(value.gameId);
    if (hit) return hit;
    const next = { ...value, away: sideOf(value.away), home: sideOf(value.home) };
    rosters.set(value.gameId, next);
    return next;
  };
  const matchupOf = (matchup: NightMatchup): NightMatchup => ({
    ...matchup,
    rosters: rostersOf(matchup.rosters),
    spotlightPlayer: matchup.spotlightPlayer ? playerOf(matchup.spotlightPlayer) : null,
  });
  const researchOf = (item: PlayerResearch): PlayerResearch => ({
    ...item,
    player: playerOf(item.player),
    team: shareTeam(item.team, teams),
    opponent: shareTeam(item.opponent, teams),
    game: gameOf(item.game),
    rosters: rostersOf(item.rosters),
    gameLog: slimLog(item.gameLog),
    priorLog: slimLog(item.priorLog),
    olderLog: slimLog(item.olderLog ?? []),
  });

  return {
    ...night,
    games: night.games.map(gameOf),
    matchups: night.matchups.map(matchupOf),
    research: night.research.map(researchOf),
  };
}

/** Same team object on every game of that club, so a season of games is not 30 copies of each club. */
export function shareGameTeams(games: readonly Game[]): Game[] {
  const teams = new Map<string, Team>();
  return games.map((game) => shareOneGame(game, teams));
}

function shareOneGame(game: Game, teams: Map<string, Team>): Game {
  return {
    ...game,
    away: { ...game.away, team: shareTeam(game.away.team, teams) },
    home: { ...game.home, team: shareTeam(game.home.team, teams) },
  };
}

function shareTeam(team: Team, teams: Map<string, Team>): Team {
  const hit = teams.get(team.id);
  if (hit) return hit;
  teams.set(team.id, team);
  return team;
}

/**
 * A played game only stores the defense rank the chart and the filters read.
 * The other ranks are empty on every log row, and writing them out once per
 * game is most of a night's page.
 */
export function slimLog(log: readonly PlayerGameLogEntry[]): PlayerGameLogEntry[] {
  return log.map((entry) => ({ ...entry, oppRanks: { dvp: entry.oppRanks.dvp } as OppRanks }));
}

function shareInjuries(teamId: string, entries: InjuryReportEntry[], injuries: Map<string, InjuryReportEntry[]>): InjuryReportEntry[] {
  if (entries.length === 0) return NO_INJURIES;
  const hit = injuries.get(teamId);
  if (hit) return hit;
  injuries.set(teamId, entries);
  return entries;
}
