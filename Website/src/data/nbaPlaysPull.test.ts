import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { compactNbaPlayCheckpoint, fetchNbaBalldontliePlays, fetchNbaEspnPlays } from "./nbaPlaysPull";

function page(orders: number[], next?: number) {
  return {
    data: orders.map((order) => ({
      order,
      period: 1,
      type: "Jumpball",
      text: "Tip",
      home_score: 0,
      away_score: 0,
      clock: "12:00",
    })),
    ...(next ? { meta: { next_cursor: next } } : {}),
  };
}

describe("BallDontLie plays fetch", () => {
  it("walks every page from the start and names the last-page cursor", async () => {
    const asked: string[] = [];
    const answer = await fetchNbaBalldontliePlays(11, async (url) => {
      asked.push(url);
      const cursor = new URL(url).searchParams.get("cursor");
      if (!cursor) return { status: 200, body: page([1, 2], 2) };
      return { status: 200, body: page([3]) };
    }, "key");
    expect(asked).toHaveLength(2);
    expect(asked[1]).toContain("cursor=2");
    expect(answer.lastPageCursor).toBe(2);
    expect(answer.body).toEqual({
      data: [
        expect.objectContaining({ order: 1 }),
        expect.objectContaining({ order: 2 }),
        expect.objectContaining({ order: 3 }),
      ],
    });
  });

  it("starts a live refresh at the saved cursor", async () => {
    const asked: string[] = [];
    const answer = await fetchNbaBalldontliePlays(
      11,
      async (url) => {
        asked.push(url);
        return { status: 200, body: page([3, 4]) };
      },
      "key",
      undefined,
      2,
    );
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("cursor=2");
    expect(answer.lastPageCursor).toBe(2);
    expect((answer.body as { data: { order: number }[] }).data.map((row) => row.order)).toEqual([3, 4]);
  });
});

describe("ESPN plays fetch", () => {
  it("asks only for the summary when the event id is already known", async () => {
    const asked: string[] = [];
    const body = await fetchNbaEspnPlays(
      { vendorId: 1, date: "2026-12-25", away: "PHI", home: "LAL", startsAt: "2026-12-26T00:00:00.000Z" },
      async (url) => {
        asked.push(url);
        return { status: 200, body: { plays: [{ id: "1" }] } };
      },
      undefined,
      "401810123",
    );
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("/summary?event=401810123");
    expect(asked[0]).toContain("site.web.api.espn.com");
    expect(body).toEqual({ plays: [{ id: "1" }] });
  });
});

describe("play checkpoint", () => {
  const previous = process.env.PICKPILOT_DATA;
  let dir = "";

  afterEach(() => {
    if (previous === undefined) delete process.env.PICKPILOT_DATA;
    else process.env.PICKPILOT_DATA = previous;
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = "";
  });

  it("keeps the last page of each game", () => {
    dir = mkdtempSync(join(tmpdir(), "nba-plays-"));
    process.env.PICKPILOT_DATA = dir;
    const file = join(dir, "balldontlie", "plays.jsonl");
    mkdirSync(join(dir, "balldontlie"), { recursive: true });
    const first = { key: "plays|1", source: "espn", body: { plays: [1] } };
    const second = { key: "plays|1", source: "espn", body: { plays: [1, 2] } };
    const other = { key: "plays|2", source: "espn", body: { plays: [3] } };
    writeFileSync(file, `${JSON.stringify(first)}\n${JSON.stringify(other)}\n${JSON.stringify(second)}\n`);
    compactNbaPlayCheckpoint();
    expect(readFileSync(file, "utf8")).toBe(`${JSON.stringify(second)}\n${JSON.stringify(other)}\n`);
  });
});
