import { shotPct, type LiveTeamTotals } from "./mockupLive";

/** One Team stats row: both clubs' figures as worded, and which club leads. */
export interface TeamStatRow {
  label: string;
  away: string;
  home: string;
  leader: "away" | "home" | null;
}

/** How many rows Team stats shows before the rest fold under Show all. */
export const TEAM_STATS_SHOWN = 6;

function pair(made: number | null, attempted: number | null): string {
  if (made === null || attempted === null) return "—";
  return `${made}-${attempted}`;
}

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

function pct(made: number | null, attempted: number | null): string {
  const value = shotPct(made, attempted);
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

/** The club ahead. Null on a tie or when either figure is missing. */
function leaderOf(away: number | null, home: number | null, fewerLeads = false): TeamStatRow["leader"] {
  if (away === null || home === null || away === home) return null;
  const awayLeads = fewerLeads ? away < home : away > home;
  return awayLeads ? "away" : "home";
}

/**
 * Both clubs' team stats in reading order: the shooting lines, then the counting stats.
 * The leader has more, except turnovers and fouls, where fewer leads.
 */
export function teamStatRows(away: LiveTeamTotals, home: LiveTeamTotals): TeamStatRow[] {
  const count = (label: string, key: "fgm" | "fg3m" | "ftm" | "oreb" | "dreb" | "reb" | "ast" | "stl" | "blk" | "tov" | "pf", text: (totals: LiveTeamTotals) => string, fewerLeads = false): TeamStatRow => ({
    label,
    away: text(away),
    home: text(home),
    leader: leaderOf(away[key], home[key], fewerLeads),
  });
  const rate = (label: string, made: "fgm" | "fg3m" | "ftm", attempted: "fga" | "fg3a" | "fta"): TeamStatRow => ({
    label,
    away: pct(away[made], away[attempted]),
    home: pct(home[made], home[attempted]),
    leader: leaderOf(shotPct(away[made], away[attempted]), shotPct(home[made], home[attempted])),
  });
  return [
    count("FG", "fgm", (totals) => pair(totals.fgm, totals.fga)),
    rate("FG%", "fgm", "fga"),
    count("3PT", "fg3m", (totals) => pair(totals.fg3m, totals.fg3a)),
    rate("3P%", "fg3m", "fg3a"),
    count("FT", "ftm", (totals) => pair(totals.ftm, totals.fta)),
    rate("FT%", "ftm", "fta"),
    count("OREB", "oreb", (totals) => shown(totals.oreb)),
    count("DREB", "dreb", (totals) => shown(totals.dreb)),
    count("REB", "reb", (totals) => shown(totals.reb)),
    count("AST", "ast", (totals) => shown(totals.ast)),
    count("STL", "stl", (totals) => shown(totals.stl)),
    count("BLK", "blk", (totals) => shown(totals.blk)),
    count("TOV", "tov", (totals) => shown(totals.tov), true),
    count("PF", "pf", (totals) => shown(totals.pf), true),
  ];
}
