import { describe, expect, it } from "vitest";
import type { Game, MarketSide } from "@/data/types";
import { broadcastCall, foregroundGame, locateBroadcastGame, pickHeroGame, selectedBroadcastGame, toBroadcastGame, toStripRows } from "./broadcast";

function side(line: number | null, price = -110): MarketSide {
  return { line, price, book: "FD", isBest: false };
}

function game(
  id: string,
  startsAt: string,
  homeSpread: number | null,
  options?: { status?: Game["status"]; total?: number | null; awayPrice?: number; homePrice?: number },
): Game {
  const total = options?.total === undefined ? 220 : options.total;
  return {
    id,
    leagueId: "nba",
    date: "2026-11-14",
    startsAt,
    status: options?.status ?? "scheduled",
    network: "NBA LP",
    venue: { name: "Arena", city: "City" },
    away: {
      team: {
        id: "aaa",
        leagueId: "nba",
        abbr: "AAA",
        city: "Away",
        nickname: "Aways",
        fullName: "Away Aways",
        color: "#000000",
        logoKey: null,
        venue: null,
      },
      record: { wins: 4, losses: 6 },
    },
    home: {
      team: {
        id: "hhh",
        leagueId: "nba",
        abbr: "HHH",
        city: "Home",
        nickname: "Homes",
        fullName: "Home Homes",
        color: "#111111",
        logoKey: null,
        venue: null,
      },
      record: { wins: 8, losses: 2 },
    },
    markets: {
      spread: { away: side(homeSpread === null ? null : -homeSpread), home: side(homeSpread) },
      moneyline: { away: side(null, options?.awayPrice ?? 150), home: side(null, options?.homePrice ?? -170) },
      total: { over: side(total, -110), under: side(total, -110) },
    },
  };
}

const early = "2026-11-14T00:00:00Z";
const late = "2026-11-14T03:00:00Z";

describe("pickHeroGame", () => {
  it("picks the scheduled game with the widest spread", () => {
    const close = game("close", early, -2);
    const wide = game("wide", late, -9.5);
    expect(pickHeroGame([close, wide])?.id).toBe("wide");
  });

  it("breaks a tie toward the earlier tip, whichever game is listed first", () => {
    const later = game("later", late, -4);
    const earlier = game("earlier", early, 4);
    expect(pickHeroGame([later, earlier])?.id).toBe("earlier");
  });

  it("does not let a finished game or a missing line take the screen from a posted spread", () => {
    const finished = game("final", early, -15, { status: "final" });
    const unposted = game("open", early, null);
    const posted = game("posted", late, -3);
    expect(pickHeroGame([finished, unposted, posted])?.id).toBe("posted");
  });

  it("falls back to the first game when nothing is scheduled", () => {
    const only = game("only", early, -6, { status: "final" });
    expect(pickHeroGame([only])?.id).toBe("only");
    expect(pickHeroGame([])).toBeNull();
  });
});

describe("selectedBroadcastGame", () => {
  const slate = [game("first", early, -2), game("second", late, -9.5)];

  it("uses the requested game, and the first game when the id is missing", () => {
    expect(selectedBroadcastGame(slate, "second")?.id).toBe("second");
    expect(selectedBroadcastGame(slate, null)?.id).toBe("first");
    expect(selectedBroadcastGame(slate, "nyk-bos")?.id).toBe("first");
  });
});

describe("foregroundGame", () => {
  const slate = [game("close", early, -2), game("wide", late, -9.5)];

  it("uses the requested game when it is on the slate", () => {
    expect(foregroundGame(slate, "close")?.id).toBe("close");
  });

  it("uses the hero when the id is missing or not on this slate", () => {
    expect(foregroundGame(slate, null)?.id).toBe("wide");
    expect(foregroundGame(slate, "nyk-bos")?.id).toBe("wide");
  });
});

describe("broadcastCall", () => {
  it("names a wide favourite and a slim total, and says nothing when the spread is missing", () => {
    expect(broadcastCall(game("wide", early, -9.5))).toBe("HHH is a 9.5-point favourite — the widest gap on tonight's board");
    expect(broadcastCall(game("slim", early, -1.5))).toBe("A 1.5-point spread: the slimmest separation on the board, total at 220");
    expect(broadcastCall(game("slim-open", early, -1.5, { total: null }))).toBe(
      "A 1.5-point spread: the slimmest separation on the board",
    );
    expect(broadcastCall(game("open", early, null))).toBeNull();
  });

  it("calls a gap the widest or the slimmest only when the rest of the slate agrees", () => {
    const wide = game("wide", late, -9.5);
    const big = game("big", early, -7.5);
    const slim = game("slim", early, -1.5);
    const slimmer = game("slimmer", late, -1);
    expect(broadcastCall(big, [big, wide])).toBe("HHH is a 7.5-point favourite");
    expect(broadcastCall(wide, [big, wide])).toBe("HHH is a 9.5-point favourite — the widest gap on tonight's board");
    expect(broadcastCall(slim, [slim, slimmer])).toBe("A 1.5-point spread, total at 220");
    expect(broadcastCall(slimmer, [slim, slimmer])).toBe("A 1-point spread: the slimmest separation on the board, total at 220");
  });

  it("prices a middle spread from the moneyline and leaves a missing total out of a pick'em", () => {
    expect(broadcastCall(game("mid", early, -4, { awayPrice: 150, homePrice: -170 }))).toBe(
      "HHH by 4 · the moneyline prices this 63% to 40%",
    );
    expect(broadcastCall(game("pk", early, 0, { total: null }))).toBe("Pick'em: the books rate this a coin flip");
  });
});

describe("toStripRows", () => {
  it("carries the spread, the home moneyline and the total", () => {
    expect(toStripRows([game("wide", early, -9.5, { homePrice: -170 })])[0]).toMatchObject({
      spreadLine: "-9.5",
      moneylinePrice: "-170",
      totalLine: "220",
    });
  });

  it("leaves a missing moneyline or total off instead of showing zero", () => {
    const open = toStripRows([game("open", early, null, { total: null, homePrice: 0 })])[0];
    expect(open.spreadLine).toBeNull();
    expect(open.moneylinePrice).toBeNull();
    expect(open.totalLine).toBeNull();
  });
});

describe("locateBroadcastGame", () => {
  it("uses the night that contains the game, and today's first game when the id is unknown", () => {
    const today = game("nyk-bos", early, -4.5);
    const later = game("lal-mem", early, 1.5);
    const slates = { "2026-11-14": [today], "2026-11-15": [later] };
    expect(locateBroadcastGame(slates, "lal-mem", "2026-11-14")?.date).toBe("2026-11-15");
    expect(locateBroadcastGame(slates, "nope", "2026-11-14")?.game.id).toBe("nyk-bos");
  });
});

describe("toBroadcastGame", () => {
  it("omits a spread and a total that have not been posted", () => {
    const view = toBroadcastGame(game("open", early, null, { total: null, homePrice: 0, awayPrice: 0 }));
    expect(view.away.spreadLine).toBeNull();
    expect(view.home.spreadLine).toBeNull();
    expect(view.away.moneylinePrice).toBeNull();
    expect(view.home.moneylinePrice).toBeNull();
    expect(view.totalSummary).toBe("");
    expect(view.call).toBeNull();
  });
});
