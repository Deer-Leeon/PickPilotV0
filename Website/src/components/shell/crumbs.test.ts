import { describe, expect, it } from "vitest";
import type { NavIndex } from "@/data/types";
import { crumbsFor, type Crumb, type CrumbInput } from "./crumbs";

const NAV: NavIndex = {
  dates: [
    { date: "2026-11-14", isToday: true, gameCount: 2 },
    { date: "2026-11-15", isToday: false, gameCount: 1 },
  ],
  games: [
    { id: "lal-mem", label: "LAL @ MEM", date: "2026-11-14", startsAt: "2026-11-15T01:00:00Z" },
    { id: "nyk-bos", label: "NYK @ BOS", date: "2026-11-14", startsAt: "2026-11-15T00:30:00Z" },
    { id: "mia-chi", label: "MIA @ CHI", date: "2026-11-15", startsAt: "2026-11-16T00:00:00Z" },
  ],
  players: [
    { id: "josh-hart", name: "Josh Hart", teamAbbr: "NYK", gameId: "nyk-bos" },
    { id: "jaylen-brown", name: "Jaylen Brown", teamAbbr: "BOS", gameId: "nyk-bos" },
    { id: "ja-morant", name: "Ja Morant", teamAbbr: "MEM", gameId: "lal-mem" },
  ],
  slateDate: "2026-11-14",
  todayGameCount: 2,
};

function crumbs(pathname: string, overrides: Partial<CrumbInput> = {}): Crumb[] {
  return crumbsFor({
    pathname,
    dateParam: null,
    league: "nba",
    leagueName: "NBA",
    nav: NAV,
    gameHref: (gameId) => `/nba/games/${gameId}/odds`,
    ...overrides,
  });
}

function menu(crumb: Crumb | undefined) {
  if (crumb?.kind !== "menu") throw new Error(`expected a menu, got ${crumb?.kind}`);
  return crumb;
}

describe("crumbsFor", () => {
  it("gives the Games board a date menu that opens the board on each night", () => {
    const [date, page] = crumbs("/nba/games");
    expect(menu(date)).toMatchObject({ label: "Tonight", value: "2026-11-14" });
    expect(menu(date).options.map((option) => option.href)).toEqual(["/nba/games", "/nba/games?date=2026-11-15"]);
    expect(menu(date).options[1]).toMatchObject({ label: "Sun Nov 15", detail: "1 game" });
    expect(page).toEqual({ kind: "text", label: "2 NBA matchups" });
  });

  it("follows the board's ?date, and ignores a date not on the slate", () => {
    expect(crumbs("/nba/games", { dateParam: "2026-11-15" })).toMatchObject([{ value: "2026-11-15", label: "Sun Nov 15" }, { label: "1 NBA matchup" }]);
    expect(crumbs("/nba/games", { dateParam: "2027-01-01" })[0]).toMatchObject({ value: "2026-11-14" });
  });

  it("makes the date plain text on the board when there is only one night", () => {
    const nav = { ...NAV, dates: NAV.dates.slice(0, 1) };
    expect(crumbs("/nba/games", { nav })[0]).toEqual({ kind: "text", label: "Tonight" });
    expect(crumbs("/nba/games/nyk-bos/odds", { nav })[0]).toEqual({ kind: "link", label: "Tonight", href: "/nba/games" });
  });

  it("gives a game page the date and a menu of that night's games, in tip order, keeping the tab", () => {
    const [date, game, ...rest] = crumbs("/nba/games/lal-mem/lineups");
    expect(menu(date).value).toBe("2026-11-14");
    expect(menu(game)).toMatchObject({ label: "LAL @ MEM", value: "lal-mem", mono: true });
    expect(menu(game).options.map((option) => option.href)).toEqual(["/nba/games/nyk-bos/lineups", "/nba/games/lal-mem/lineups"]);
    expect(menu(game).options[0]!.detail).toMatch(/ET$/);
    expect(rest).toEqual([]);
  });

  it("names a game that is alone on its night without a menu", () => {
    expect(crumbs("/nba/games/mia-chi/odds")[1]).toEqual({ kind: "text", label: "MIA @ CHI", mono: true });
  });

  it("gives a player page the date, a link to the game's remembered tab, and a menu of both rosters", () => {
    const [date, game, player] = crumbs("/nba/players/josh-hart", { gameHref: (gameId) => `/nba/games/${gameId}/lineups?rotation=full` });
    expect(menu(date).value).toBe("2026-11-14");
    expect(game).toEqual({ kind: "link", label: "NYK @ BOS", href: "/nba/games/nyk-bos/lineups?rotation=full", mono: true });
    expect(menu(player)).toMatchObject({ label: "Josh Hart", value: "josh-hart" });
    expect(menu(player).options).toEqual([
      { value: "josh-hart", label: "Josh Hart", detail: "NYK", href: "/nba/players/josh-hart" },
      { value: "jaylen-brown", label: "Jaylen Brown", detail: "BOS", href: "/nba/players/jaylen-brown" },
    ]);
  });

  it("gives the player props index tonight's date and its name", () => {
    expect(crumbs("/nba/players")).toMatchObject([{ kind: "menu", value: "2026-11-14" }, { kind: "text", label: "Player props" }]);
  });

  it("leaves the leaders page as it was", () => {
    expect(crumbs("/nba/leaders")).toEqual([{ kind: "text", label: "Leaders" }]);
  });

  it("falls back to the date alone for an unknown game or player", () => {
    expect(crumbs("/nba/games/nope/odds")).toHaveLength(1);
    expect(crumbs("/nba/players/nope")).toHaveLength(1);
  });
});
