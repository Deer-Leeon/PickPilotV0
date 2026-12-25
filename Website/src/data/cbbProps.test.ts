import { describe, expect, it } from "vitest";
import type { SavedCbbGame, SavedCbbPlayerGame, SavedCbbProp, SavedCbbTeam } from "./fixtures/cbb/savedCbb";
import {
  cbbGameStarted,
  cbbPropDue,
  joinCbbPropName,
  matchCbbOddsEvent,
  mergeCbbProps,
  propsFromCbbEvent,
  type OddsApiEventOdds,
} from "./cbbProps";

const msu: SavedCbbTeam = { id: "127", abbr: "MSU", city: "Michigan State", nickname: "Michigan St", fullName: "Michigan State Spartans", color: "#173f35", conference: "Big Ten" };
const oak: SavedCbbTeam = { id: "2473", abbr: "OAK", city: "Oakland", nickname: "Oakland", fullName: "Oakland Golden Grizzlies", color: "#04091c", conference: "Horizon League" };

const game: SavedCbbGame = {
  id: "401925759",
  date: "2026-12-22",
  startsAt: "2026-12-22T23:00:00.000Z",
  status: "scheduled",
  away: "2473",
  home: "127",
  awayScore: null,
  homeScore: null,
  awayHalves: null,
  homeHalves: null,
  neutral: false,
};

const fears: SavedCbbPlayerGame = {
  gameId: "401924856",
  date: "2026-12-19",
  team: "127",
  playerId: "4711255",
  name: "Jeremy Fears Jr.",
  position: "G",
  min: 34,
  pts: 14,
  reb: 3,
  ast: 8,
  fg3m: 1,
  fgm: 5,
  fga: 11,
  starter: true,
};

const twin: SavedCbbPlayerGame = { ...fears, playerId: "1", name: "Jeremy Fears" };

function odds(bookmakers: OddsApiEventOdds["bookmakers"]): OddsApiEventOdds {
  return {
    id: "evt",
    commence_time: "2026-12-22T23:00:00Z",
    home_team: "Michigan State Spartans",
    away_team: "Oakland Golden Grizzlies",
    bookmakers,
  };
}

function book(key: string, player: string, line: number, over: number, under: number) {
  return {
    key,
    markets: [
      {
        key: "player_points",
        outcomes: [
          { name: "Over", description: player, price: over, point: line },
          { name: "Under", description: player, price: under, point: line },
        ],
      },
    ],
  };
}

describe("college Odds API props", () => {
  it("matches an event to a saved game by Eastern date and club names", () => {
    expect(matchCbbOddsEvent(odds([]), [game], [msu, oak])?.id).toBe("401925759");
    expect(matchCbbOddsEvent({ ...odds([]), home_team: "Michigan State Michigan St" }, [game], [msu, oak])?.id).toBe("401925759");
    expect(matchCbbOddsEvent({ ...odds([]), commence_time: "2026-12-23T23:00:00Z" }, [game], [msu, oak])).toBeNull();
    expect(matchCbbOddsEvent({ ...odds([]), home_team: "Unknown Club" }, [game], [msu, oak])).toBeNull();
    const fsu: SavedCbbTeam = { id: "52", abbr: "FSU", city: "Florida State", nickname: "Seminoles", fullName: "Florida State Seminoles", color: "#782F40", conference: "ACC" };
    const syr: SavedCbbTeam = { id: "183", abbr: "SYR", city: "Syracuse", nickname: "Orange", fullName: "Syracuse Orange", color: "#F76900", conference: "ACC" };
    const fsuGame: SavedCbbGame = { ...game, id: "10885250", date: "2026-12-29", startsAt: "2026-12-29T23:00:00.000Z", away: "183", home: "52" };
    expect(matchCbbOddsEvent({ id: "fsu", commence_time: "2026-12-29T23:00:00Z", home_team: "Florida St Seminoles", away_team: "Syracuse Orange" }, [fsuGame], [fsu, syr])?.id).toBe("10885250");
  });

  it("asks a listed game that has not tipped, even when it is more than two days out", () => {
    const later = { ...game, date: "2026-12-29", startsAt: "2026-12-29T23:00:00.000Z" };
    const now = new Date("2026-12-25T06:00:00.000Z");
    expect(cbbPropDue(later, now, undefined)).toBe(true);
    expect(cbbPropDue(later, now, now.getTime() - 5 * 60_000)).toBe(false);
    expect(cbbPropDue({ ...later, status: "final" }, now, undefined)).toBe(false);
  });

  it("prefers FanDuel, then DraftKings, then BetMGM, then the first other book with both sides", () => {
    const rows = propsFromCbbEvent(
      odds([book("draftkings", "Jeremy Fears Jr.", 16.5, -115, -105), book("fanduel", "Jeremy Fears Jr.", 16.5, -110, -110), book("betmgm", "Jeremy Fears Jr.", 17.5, -108, -112)]),
      game,
      [fears],
    );
    expect(rows).toEqual([
      { gameId: "401925759", date: "2026-12-22", playerId: "4711255", stat: "PTS", line: 16.5, over: -110, under: -110, book: "FD" },
    ]);
    const fallback = propsFromCbbEvent(odds([book("pinnacle", "Jeremy Fears Jr.", 16.5, -105, -115), book("caesars", "Jeremy Fears Jr.", 16.5, -120, -100)]), game, [fears]);
    expect(fallback[0]?.book).toBe("PIN");
  });

  it("drops an unmatched or ambiguous name", () => {
    expect(joinCbbPropName("Nobody", [fears])).toBeNull();
    expect(joinCbbPropName("Jeremy Fears Jr.", [fears, twin])).toBeNull();
    expect(propsFromCbbEvent(odds([book("fanduel", "Unknown Player", 10.5, -110, -110)]), game, [fears])).toEqual([]);
    expect(propsFromCbbEvent(odds([book("fanduel", "Jeremy Fears Jr.", 16.5, -110, -110)]), game, [fears, twin])).toEqual([]);
  });

  it("freezes the last pre-tip prices after tip, and leaves a started game with no saved prop empty", () => {
    const saved: SavedCbbProp[] = [{ gameId: "401925759", date: "2026-12-22", playerId: "4711255", stat: "PTS", line: 16.5, over: -110, under: -110, book: "FD" }];
    const started = { ...game, status: "live" as const };
    const now = new Date("2026-12-22T23:05:00.000Z");
    expect(cbbGameStarted(started, now)).toBe(true);
    const frozen = mergeCbbProps(saved, [{ ...saved[0]!, line: 18.5, over: -105, under: -115 }], [started], new Set(["401925759"]), now);
    expect(frozen).toEqual([{ ...saved[0]!, live: true }]);
    expect(mergeCbbProps([], [{ ...saved[0]!, line: 18.5 }], [started], new Set(["401925759"]), now)).toEqual([]);
  });
});
