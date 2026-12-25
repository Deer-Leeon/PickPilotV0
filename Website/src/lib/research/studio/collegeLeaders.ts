import type { CollegeProp, Game, LeaderRow, Position, StatId, Team } from "@/data/types";
import { cbbGameId, cbbTeam } from "@/data/cbbSchedule";
import type { SavedCbb } from "@/data/savedCbbLoad";
import type { CollegePlayerBox } from "./collegePlayers";
import { computeHitRate } from "@/lib/research/hitRate";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { collegeStatValues } from "./collegePlayerResearch";
import { collegeStudioPlayerId, type CollegePlayerLogGame } from "./collegePlayers";

const MIN_SAMPLE = 8;
const MIN_MINUTES = 20;
const MIN_LINE = 1.5;

function listedPosition(position: string): Position {
  const key = position.trim().toUpperCase();
  if (key === "PG" || key === "SG" || key === "SF" || key === "PF" || key === "C" || key === "G" || key === "F") return key;
  if (key.startsWith("G")) return "G";
  if (key.startsWith("C")) return "C";
  return "F";
}

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function logFor(playerId: string, team: Team, logs: readonly CollegePlayerBox[], games: readonly Game[], through: string): CollegePlayerLogGame[] {
  const espnTeam = team.id.replace(/^cbb-/, "");
  const byDate = new Map(games.filter((game) => game.away.team.id === team.id || game.home.team.id === team.id).map((game) => [game.date, game]));
  const rows: CollegePlayerLogGame[] = [];
  for (const row of logs) {
    if (row.playerId !== playerId || row.team !== espnTeam || row.min === null || row.min <= 0 || row.date > through) continue;
    const game = byDate.get(row.date);
    if (!game) continue;
    const isHome = game.home.team.id === team.id;
    rows.push({
      id: game.id,
      date: row.date,
      opponentAbbr: (isHome ? game.away.team : game.home.team).abbr,
      isHome,
      min: row.min,
      pts: row.pts,
      reb: row.reb,
      ast: row.ast,
      fg3m: row.fg3m,
      fgm: row.fgm,
      fga: row.fga,
      starter: row.starter,
    });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

function lastAppearance(playerId: string, logs: readonly CollegePlayerBox[], through: string): CollegePlayerBox | null {
  return [...logs].filter((row) => row.playerId === playerId && row.date <= through && row.min !== null && row.min > 0).sort((a, b) => b.date.localeCompare(a.date) || b.gameId.localeCompare(a.gameId))[0] ?? null;
}

/** One night's college props that have a real sample. A short sample or a missing line stays off. */
export function buildCollegeLeaders(saved: SavedCbb, date: string, games: readonly Game[]): LeaderRow[] {
  const teams = new Map(saved.teams.map((row) => [row.id, cbbTeam(row)]));
  const studioId = new Map(saved.games.map((game) => [game.id, cbbGameId(game, teams)]));
  const night = games.filter((game) => game.date === date);
  const rows: LeaderRow[] = [];
  for (const game of night) {
    const posted = saved.props.filter((prop) => prop.date === date && studioId.get(prop.gameId) === game.id);
    const byPlayer = new Map<string, CollegeProp[]>();
    for (const prop of posted) {
      const list = byPlayer.get(prop.playerId);
      if (list) list.push(prop);
      else byPlayer.set(prop.playerId, [prop]);
    }
    for (const [playerId, mine] of byPlayer) {
      const prior = lastAppearance(playerId, saved.logs, date);
      if (!prior) continue;
      const team = prior.team === game.home.team.id.replace(/^cbb-/, "") ? game.home.team : prior.team === game.away.team.id.replace(/^cbb-/, "") ? game.away.team : null;
      if (!team) continue;
      const log = logFor(playerId, team, saved.logs, games, date);
      const minutes = mean(log.flatMap((item) => (item.min === null ? [] : [item.min]))) ?? 0;
      if (log.length < MIN_SAMPLE || minutes < MIN_MINUTES) continue;
      const home = team.id === game.home.team.id;
      const slug = collegeStudioPlayerId(playerId);
      for (const prop of mine) {
        if (prop.line < MIN_LINE || prop.over === 0) continue;
        const values = collegeStatValues(log, prop.stat);
        const hitRate = computeHitRate(values, prop.line);
        if (hitRate.total === 0) continue;
        const results = values.map((value) => value > prop.line);
        const label = `Over ${prop.line} ${STAT_FAMILIES[prop.stat].shortLabel}`;
        rows.push({
          id: `prop:${slug}:${prop.stat}:over:${prop.line}`,
          kind: "player",
          category: prop.stat === "PTS" || prop.stat === "REB" || prop.stat === "AST" || prop.stat === "3PM" ? prop.stat : "COMBO",
          name: prior.name,
          team,
          headshotKey: null,
          matchupLabel: `${home ? "vs" : "@"} ${home ? game.away.team.abbr : game.home.team.abbr}`,
          propLabel: label,
          slipShort: "OVER",
          position: listedPosition(prior.position),
          line: prop.line,
          averages: { season: mean(values), l5: mean(values.slice(-5)), l10: mean(values.slice(-10)) },
          slipTitle: `${prior.name} ${label}`,
          slipSubtitle: `${hitRate.hits}/${hitRate.total} this season`,
          gameId: game.id,
          date: game.date,
          hits: hitRate.hits,
          sample: hitRate.total,
          lastFive: results.slice(-5),
          lastTen: results.slice(-10),
          price: prop.over,
          book: prop.book,
          grade: null,
          target: { kind: "player", playerId: slug, stat: prop.stat as StatId },
        });
      }
    }
  }
  return rows.sort((a, b) => b.hits / b.sample - a.hits / a.sample || b.sample - a.sample || a.id.localeCompare(b.id));
}
