import { describe, expect, it, vi } from "vitest";
import { fillUnderPrices, lacksUnderPrice, type PackedBoardRow } from "@/lib/research/broadcast/boardRowPack";
import type { PlayerFile, PlayerNightFile } from "@/lib/research/broadcast/playerFile";
import type { PlayerProp, StatId } from "../types";
import { olderNightPrices } from "./olderNightPrices";

type View = PackedBoardRow["views"][number];
function view(line: number | null, under?: number): View {
  const packed: View = [line, line === null ? null : -110, null, 5, 10, null, []];
  if (under !== undefined) packed.push(under);
  return packed;
}
const row = (views: View[], extra: Partial<PackedBoardRow> = {}): PackedBoardRow => ({ id: "a", name: "A", position: "G", headshotKey: null, teamAbbr: "NYK", matchup: "@ BOS", gameId: "nyk-bos", out: false, views, featured: "PTS", ...extra });
const prop = (stat: StatId, line: number, under = 120, over = -110): PlayerProp => ({ playerId: "a", gameId: "nyk-bos", stat, line, over: { price: over, book: "FD" }, under: { price: under, book: "FD" }, grade: null, isFeatured: false });

const night = (rows: PackedBoardRow[]) =>
  ({
    rows,
    players: { a: "file-a" },
    matchups: [{ rosters: { gameId: "nyk-bos", away: { starters: [{ player: { id: "a" }, featuredProp: prop("PTS", 20.5, -105) }], bench: [] }, home: { starters: [], bench: [] } } }],
  }) as unknown as PlayerNightFile;

describe("under prices on older rows", () => {
  it("fills a view from the prop on the same line and over price", () => {
    const older = row([view(20.5), view(5.5), view(null)], { featured: "PRA", own: view(30.5) });
    expect(lacksUnderPrice(older)).toBe(true);
    const filled = fillUnderPrices(older, [prop("PTS", 20.5), prop("REB", 5.5, 0), prop("PRA", 30.5, -130)]);
    expect(filled.views.map((entry) => entry[7])).toEqual([120, null, undefined]);
    expect(filled.own![7]).toBe(-130);
    expect(filled.views.map((entry) => entry[8])).toEqual(["FD", "FD", undefined]);
    expect(lacksUnderPrice(filled)).toBe(false);
    expect(older.views[0]).toHaveLength(7);
    expect(fillUnderPrices(older, [prop("PTS", 21.5), prop("REB", 5.5, 120, -115)])).toEqual(older);
  });

  it("reads nothing for a night that carries its prices", async () => {
    const read = vi.fn();
    const rows = [row([view(20.5, -105)])];
    expect(await olderNightPrices({ read, wait: 100 })(night(rows))).toBe(rows);
    expect(read).not.toHaveBeenCalled();
  });

  it("takes the featured price from the roster and the rest from the player's file, once", async () => {
    const read = vi.fn(async (): Promise<Pick<PlayerFile, "props">> => ({ props: [prop("PTS", 20.5, -105), prop("REB", 5.5, 140)] }));
    const fill = olderNightPrices({ read, wait: 1_000 });
    expect((await fill(night([row([view(20.5)])])))[0]!.views[0]![7]).toBe(-105);
    expect(read).not.toHaveBeenCalled();
    for (let turn = 0; turn < 2; turn += 1) {
      const [filled] = await fill(night([row([view(20.5), view(5.5)])]));
      expect(filled!.views.map((entry) => entry[7])).toEqual([-105, 140]);
    }
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("opens with what it has when a file fails or is late", async () => {
    const rows = [row([view(20.5), view(5.5)])];
    for (const read of [() => Promise.reject(new Error("down")), () => new Promise<never>(() => undefined)]) {
      const [filled] = await olderNightPrices({ read, wait: 10 })(night(rows));
      expect(filled!.views.map((entry) => entry[7])).toEqual([-105, undefined]);
    }
  });
});
