import { describe, expect, it } from "vitest";
import type { InjuryStatus, StatId } from "@/data/types";
import { SAMPLE_GAME } from "@/lib/research/knownGame";
import { injuryMark } from "../injuryMark";
import { columnRoster, foldedLabel, foldedMarks, isUnfolded, rosterOrder } from "./columnRoster";
import type { BoardRow, BoardView } from "./playerBoard";

const away = SAMPLE_GAME.away.team;
const home = SAMPLE_GAME.home.team;
const view = (stat: StatId, line: number | null): BoardView => ({ stat, line, overPrice: null, grade: null, hits: null, total: null, rate: null, bars: [], defenseRank: null });
const row = (id: string, abbr: string, pts: number | null, reb: number | null = null, gameId = SAMPLE_GAME.id): BoardRow => ({
  ...view("PTS", pts),
  id,
  name: id,
  position: "G",
  headshotKey: null,
  teamAbbr: abbr,
  matchup: "",
  gameId,
  byStat: { PTS: view("PTS", pts), REB: view("REB", reb) },
});

const rows = [row("h1", home.abbr, 9.5), row("a1", away.abbr, null), row("a2", away.abbr, 20.5, 6.5), row("x", away.abbr, 5.5, 5.5, "other")];
const ids = (list: readonly BoardRow[]) => list.map((entry) => entry.id);

describe("columnRoster", () => {
  it("groups by club, away first, and folds players without a line", () => {
    const [first, second] = columnRoster(rows, SAMPLE_GAME, "PTS");
    expect(first!.team).toBe(away);
    expect(ids(first!.shown)).toEqual(["a2"]);
    expect(ids(first!.folded)).toEqual(["a1"]);
    expect(ids(second!.shown)).toEqual(["h1"]);
  });

  it("uses the chosen stat and lists a club with no lines unfolded", () => {
    const [first, second] = columnRoster(rows, SAMPLE_GAME, "REB");
    expect(first!.shown[0]).toMatchObject({ stat: "REB", line: 6.5 });
    expect(ids(second!.shown)).toEqual(["h1"]);
    expect(second!.folded).toEqual([]);
  });

  it("leaves out a club with nobody", () => {
    expect(columnRoster(rows.slice(0, 1), SAMPLE_GAME, "PTS").map((group) => group.team)).toEqual([home]);
  });
});

describe("rosterOrder", () => {
  const groups = columnRoster(rows, SAMPLE_GAME, "PTS");

  it("follows the screen and skips folded players", () => {
    expect(rosterOrder(groups, {}, null)).toEqual(["a2", "h1"]);
    expect(rosterOrder(groups, { [away.id]: true }, null)).toEqual(["a2", "a1", "h1"]);
  });

  it("unfolds the open player's group unless the reader folded it", () => {
    expect(isUnfolded(groups[0]!, {}, "a1")).toBe(true);
    expect(isUnfolded(groups[0]!, { [away.id]: false }, "a1")).toBe(false);
  });

  it("counts the folded players", () => {
    expect(foldedLabel(3)).toBe("+3 players without lines");
    expect(foldedLabel(1)).toBe("+1 player without a line");
  });
});

const mark = (status: InjuryStatus, minutes: number | null = null, injury = "Ankle") => injuryMark({ status, injury, minutes }, { date: "2026-12-30", status: "scheduled" })!;

describe("players who are out", () => {
  const club = [
    { ...row("g", away.abbr, null), injury: mark("OUT", 20, "G League - Two-Way (2026-12-30, NOP@DET).") },
    { ...row("low", away.abbr, null), injury: mark("OUT", 10) },
    { ...row("high", away.abbr, null), injury: mark("OUT", 30) },
    row("fit", away.abbr, null),
  ];

  it("come after the others without a line, folded or not", () => {
    expect(ids(columnRoster(club, SAMPLE_GAME, "PTS")[0]!.shown)).toEqual(["fit", "high", "low", "g"]);
    const [group] = columnRoster([...club, { ...row("lined", away.abbr, 9.5), injury: mark("OUT", 30) }, row("next", away.abbr, 8.5)], SAMPLE_GAME, "PTS");
    expect(ids(group!.shown)).toEqual(["lined", "next"]);
    expect(ids(group!.folded)).toEqual(["fit", "high", "low", "g"]);
  });

  it("lists players with a line from the biggest line down", () => {
    const club = [row("low", away.abbr, 8.5), row("high", away.abbr, 22.5), row("mid", away.abbr, 15.5)];
    expect(ids(columnRoster(club, SAMPLE_GAME, "PTS")[0]!.shown)).toEqual(["high", "mid", "low"]);
  });
});

describe("foldedMarks", () => {
  const marked = (id: string, status: InjuryStatus) => ({ id, injury: mark(status) });

  it("is empty when nobody folded is marked", () => {
    expect(foldedMarks(rows)).toEqual([]);
  });

  it("counts each marked player once, by status", () => {
    expect(foldedMarks([marked("a", "QUESTIONABLE"), marked("b", "DOUBTFUL"), marked("c", "QUESTIONABLE"), marked("a", "QUESTIONABLE"), { id: "d" }])).toEqual([{ count: 3, tone: "warn", spoken: "2 questionable, 1 doubtful" }]);
  });

  it("gives each tone its own count", () => {
    expect(foldedMarks([marked("a", "OUT"), marked("b", "QUESTIONABLE"), marked("c", "OUT")])).toEqual([
      { count: 1, tone: "warn", spoken: "1 questionable" },
      { count: 2, tone: "bad", spoken: "2 out" },
    ]);
  });
});
