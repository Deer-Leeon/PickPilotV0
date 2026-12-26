import { describe, expect, it } from "vitest";
import { getNbaGameTape, getRealGames } from "@/data/repository";
import { ensureSavedNbaFromFiles } from "@/data/savedNba";
import { boxGroups, scoringSummary } from "./liveSummary";
import { boxScore, gameCardFinal, latestPlays, leadSeries, namesMatch, periodLine, scoreAt, scoringRuns, teamTotals } from "./mockupLive";
import { nbaGameLive } from "./nbaGameLive";

const DATE = "2026-12-23";
const GAME_ID = "sas-bkn";

async function sasBkn() {
  const saved = ensureSavedNbaFromFiles();
  const game = (await getRealGames("nba")).find((row) => row.date === DATE && row.id === GAME_ID);
  const tape = await getNbaGameTape(DATE, GAME_ID);
  const lineup = saved.lineups.find((row) => row.date === DATE && row.away === "SAS" && row.home === "BKN") ?? null;
  if (!game || !tape) throw new Error("The SAS–BKN seed final or tape is missing.");
  return { saved, game, tape, lineup };
}

describe("nbaGameLive", () => {
  it("turns the SAS–BKN tape from 23 Dec into the Game card figures", async () => {
    const { saved, game, tape, lineup } = await sasBkn();
    const row = nbaGameLive(game, tape.plays, lineup);
    expect(row).not.toBeNull();
    expect(row?.periods).toBe("quarters");
    expect(row?.missing).toBeNull();
    expect(row?.spotsSaved).toBe(true);
    expect(row?.plays?.length).toBe(tape.plays.length);
    expect(row?.status).toBe("final");
    expect(row?.game).toEqual({ date: DATE, away: game.away.team, home: game.home.team });

    const plays = row!.plays!;
    const score = scoreAt(plays, null);
    expect(score).toEqual({ away: 94, home: 90 });
    const periods = periodLine(plays, null, "quarters");
    expect(periods.map((period) => period.label)).toEqual(["Q1", "Q2", "Q3", "Q4"]);
    expect(periods.every((period) => period.away !== null && period.home !== null)).toBe(true);
    expect(periods.reduce((sum, period) => sum + (period.away ?? 0), 0)).toBe(score.away);
    expect(periods.reduce((sum, period) => sum + (period.home ?? 0), 0)).toBe(score.home);
    expect(scoringSummary(periods, score).total).toEqual(score);

    const latest = latestPlays(plays, null);
    expect(latest).toHaveLength(5);
    expect(latest.map((play) => play.order)).toEqual([...plays].slice(-5).reverse().map((play) => play.order));

    const totals = teamTotals(plays, null, "SAS", "BKN");
    expect(totals.away.pts).toBe(94);
    expect(totals.home.pts).toBe(90);

    const box = boxScore(plays, null, { rosters: row!.rosters, away: "SAS", home: "BKN", kind: "quarters" });
    const wemby = box.find((player) => namesMatch(player.name, "Victor Wembanyama"));
    const savedBox = saved.logs.find((line) => line.date === DATE && line.away === "SAS" && line.home === "BKN" && line.name === "Victor Wembanyama");
    expect(wemby?.pts).toBe(25);
    expect(wemby?.pts).toBe(savedBox?.pts);
    for (const side of ["away", "home"] as const) {
      const starters = row!.rosters![side].filter((entry) => entry.starter);
      expect(starters).toHaveLength(5);
      const groups = boxGroups(box, row!.rosters, side, row!.game![side].abbr);
      expect(groups.starters?.map((entry) => entry.name).sort()).toEqual(starters.map((entry) => entry.name).sort());
    }

    expect(leadSeries(plays, null, "quarters").length).toBeGreaterThan(0);
    const runs = scoringRuns(plays, null);
    expect(runs.length).toBeGreaterThan(0);
    expect(runs.every((run) => run.points >= 8)).toBe(true);
  });

  it("keeps a missing period score null", async () => {
    const { game, tape, lineup } = await sasBkn();
    const first = tape.plays[0]!;
    const plays = [
      { ...first, period: 1, awayScore: 2, homeScore: 0 },
      { ...first, order: first.order + 1, period: 2, awayScore: null, homeScore: null },
    ];
    const row = nbaGameLive(game, plays, lineup);
    const periods = periodLine(row!.plays!, null, "quarters");
    expect(periods[0]).toMatchObject({ label: "Q1", away: 2, home: 0 });
    expect(periods[1]?.away).toBeNull();
    expect(periods[1]?.home).toBeNull();
  });

  it("stays empty when the plays were not saved", async () => {
    const { game, lineup } = await sasBkn();
    for (const plays of [null, []] as const) {
      const row = nbaGameLive(game, plays, lineup);
      expect(row?.missing).toBe("no-plays");
      expect(row?.plays).toBeNull();
      expect(row?.spotsSaved).toBe(false);
      expect(row?.rosters).toBeNull();
    }
  });

  it("marks spots unsaved when the field goals have no coordinates", async () => {
    const { game, tape, lineup } = await sasBkn();
    const plays = tape.plays.map((play) => ({ ...play, x: null, y: null }));
    expect(nbaGameLive(game, plays, lineup)?.spotsSaved).toBe(false);
  });

  it("fills blank tape names from the played lineup so the box can be counted", async () => {
    const { saved, game, tape, lineup } = await sasBkn();
    const blank = tape.plays.map((play) => ({ ...play, names: [] as string[] }));
    const row = nbaGameLive(game, blank, lineup);
    const plays = row!.plays!;
    expect(plays.some((play) => play.names.length > 0)).toBe(true);
    const box = boxScore(plays, null, { rosters: row!.rosters, away: "SAS", home: "BKN", kind: "quarters" });
    const wemby = box.find((player) => namesMatch(player.name, "Victor Wembanyama"));
    const savedBox = saved.logs.find((line) => line.date === DATE && line.away === "SAS" && line.home === "BKN" && line.name === "Victor Wembanyama");
    expect(wemby?.pts).toBe(25);
    expect(wemby?.pts).toBe(savedBox?.pts);
    const totals = teamTotals(plays, null, "SAS", "BKN");
    expect(totals.away.ast).toBeGreaterThan(0);
    expect(totals.home.ast).toBeGreaterThan(0);
  });

  it("leaves blank names blank when the played lineup was not saved", async () => {
    const { game, tape } = await sasBkn();
    const blank = tape.plays.map((play) => ({ ...play, names: [] as string[] }));
    const row = nbaGameLive(game, blank, null);
    expect(row?.plays?.every((play) => play.names.length === 0)).toBe(true);
    expect(row?.rosters).toBeNull();
  });

  it("does not name starters from a projected or missing lineup", async () => {
    const { game, tape, lineup } = await sasBkn();
    expect(nbaGameLive(game, tape.plays, null)?.rosters).toBeNull();
    expect(nbaGameLive(game, tape.plays, lineup ? { ...lineup, source: "projected" } : null)?.rosters).toBeNull();
  });

  it("returns null for a scheduled or postponed game", async () => {
    const scheduled = (await getRealGames("nba")).find((row) => row.status === "scheduled");
    expect(scheduled).toBeDefined();
    expect(nbaGameLive(scheduled!, [], null)).toBeNull();
    expect(nbaGameLive({ ...scheduled!, status: "postponed" }, [], null)).toBeNull();
  });

  it("turns a cut-short SAS–BKN tape into live figures and a clock", async () => {
    const { game, tape, lineup } = await sasBkn();
    const cut = tape.plays.findIndex((play, index) => index > 20 && play.clock !== null && play.awayScore !== null && play.homeScore !== null);
    expect(cut).toBeGreaterThan(20);
    const kept = tape.plays.slice(0, cut + 1);
    const last = kept[kept.length - 1]!;
    const liveGame = { ...game, status: "live" as const, away: { ...game.away, score: last.awayScore }, home: { ...game.home, score: last.homeScore } };
    const row = nbaGameLive(liveGame, kept, lineup);
    expect(row?.status).toBe("live");
    expect(row?.missing).toBeNull();
    expect(row?.plays?.length).toBe(kept.length);
    const plays = row!.plays!;
    expect(scoreAt(plays, null)).toEqual({ away: last.awayScore, home: last.homeScore });
    expect(plays[plays.length - 1]?.clock).toBe(last.clock);
    expect(plays[plays.length - 1]?.period).toBe(last.period);
    expect(gameCardFinal(row!.status, plays, null)).toBe(false);
    expect(row?.score).toEqual({ away: last.awayScore, home: last.homeScore });
  });

  it("keeps the later of a live tape and the saved scoreboard", async () => {
    const { game, tape, lineup } = await sasBkn();
    const kept = tape.plays.slice(0, 40);
    const last = kept[kept.length - 1]!;
    const behind = nbaGameLive(
      { ...game, status: "live", away: { ...game.away, score: (last.awayScore ?? 0) + 3 }, home: { ...game.home, score: last.homeScore } },
      kept,
      lineup,
    );
    expect(behind?.score).toEqual({ away: (last.awayScore ?? 0) + 3, home: last.homeScore });
    const ahead = nbaGameLive(
      { ...game, status: "live", away: { ...game.away, score: 0 }, home: { ...game.home, score: 0 } },
      kept,
      lineup,
    );
    expect(ahead?.score).toEqual({ away: last.awayScore, home: last.homeScore });
  });

  it("keeps a missing period score null on a live tape", async () => {
    const { game, tape, lineup } = await sasBkn();
    const first = tape.plays[0]!;
    const plays = [
      { ...first, period: 1, awayScore: 2, homeScore: 0 },
      { ...first, order: first.order + 1, period: 2, awayScore: null, homeScore: null },
    ];
    const row = nbaGameLive({ ...game, status: "live" }, plays, lineup);
    const periods = periodLine(row!.plays!, null, "quarters");
    expect(row?.status).toBe("live");
    expect(periods[0]).toMatchObject({ label: "Q1", away: 2, home: 0 });
    expect(periods[1]?.away).toBeNull();
    expect(periods[1]?.home).toBeNull();
  });

  it("stays empty when a live game's plays were not saved", async () => {
    const { game, lineup } = await sasBkn();
    const liveGame = { ...game, status: "live" as const };
    for (const plays of [null, []] as const) {
      const row = nbaGameLive(liveGame, plays, lineup);
      expect(row?.status).toBe("live");
      expect(row?.missing).toBe("no-plays");
      expect(row?.plays).toBeNull();
      expect(row?.spotsSaved).toBe(false);
      expect(row?.rosters).toBeNull();
    }
  });

  it("fills blank names on a live tape only from an actual lineup", async () => {
    const { game, tape, lineup } = await sasBkn();
    const kept = tape.plays.slice(0, 40).map((play) => ({ ...play, names: [] as string[] }));
    const liveGame = { ...game, status: "live" as const };
    const filled = nbaGameLive(liveGame, kept, lineup);
    expect(filled?.plays?.some((play) => play.names.length > 0)).toBe(true);
    expect(nbaGameLive(liveGame, kept, null)?.plays?.every((play) => play.names.length === 0)).toBe(true);
    expect(nbaGameLive(liveGame, kept, lineup ? { ...lineup, source: "projected" } : null)?.plays?.every((play) => play.names.length === 0)).toBe(true);
    expect(nbaGameLive(liveGame, kept, lineup ? { ...lineup, source: "projected" } : null)?.rosters).toBeNull();
  });
});
