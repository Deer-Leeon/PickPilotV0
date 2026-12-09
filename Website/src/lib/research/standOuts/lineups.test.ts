import { beforeAll, describe, expect, it } from "vitest";
import { studioLinks } from "@/lib/routes";
import { getSlatePlayers } from "@/data/repository";
import type { RotationPlayer } from "@/data/types";
import { formStandOuts } from "./lineups";

const LINKS = studioLinks("nba");

let players: RotationPlayer[];

beforeAll(async () => {
  const { rosters } = (await getSlatePlayers("nba")).find(({ game }) => game.id === "nyk-bos")!;
  players = [...rosters.away.starters, ...rosters.home.starters];
});

/** A real player with the scoring averages a test needs. */
function scoring(entry: RotationPlayer, l3: number, l5: number, season: number): RotationPlayer {
  const line = (pts: number) => ({ pts, reb: 5, ast: 5 });
  return { ...entry, averages: { l3: line(l3), l5: line(l5), season: line(season) } };
}

describe("formStandOuts", () => {
  it("calls a player hot or cold against the season, biggest swing first", () => {
    const found = formStandOuts([scoring(players[0], 20, 24, 20), scoring(players[1], 20, 12, 20), scoring(players[2], 20, 21, 20)], "l5", "PTS", LINKS);
    expect(found.map((item) => [item.subject, item.tone])).toEqual([
      [players[1].player.name, "bad"],
      [players[0].player.name, "good"],
    ]);
    expect(found[0]).toMatchObject({ figure: "-8.0", text: "12.0 PTS last 5 · 20.0 this season" });
    expect(found[1]).toMatchObject({ figure: "+4.0", text: "24.0 PTS last 5 · 20.0 this season" });
    expect(found[0].targets).toEqual([`player:${players[1].player.id}`, `team:${players[1].player.teamId}`]);
    expect(found[0].href).toBe(`/nba/studio/players?player=${players[1].player.id}`);
  });

  it("compares last 10 with the season, and stays quiet on a head-to-head sample of two games", () => {
    const entry = scoring(players[0], 20, 20, 20);
    entry.samples = {
      ...entry.samples,
      l10: { averages: { pts: 30, reb: 5, ast: 5 }, games: 10 },
      h2h: { averages: { pts: 40, reb: 5, ast: 5 }, games: 2 },
    };
    expect(formStandOuts([entry], "l10", "PTS", LINKS)[0]).toMatchObject({ figure: "+10.0", text: "30.0 PTS last 10 · 20.0 this season" });
    expect(formStandOuts([entry], "h2h", "PTS", LINKS)).toEqual([]);
  });

  it("measures form over the window on screen, and over the last five for the season window", () => {
    const entry = scoring(players[0], 30, 20, 20);
    expect(formStandOuts([entry], "l3", "PTS", LINKS)).toHaveLength(1);
    expect(formStandOuts([entry], "l3", "PTS", LINKS)[0].text).toContain("last 3");
    expect(formStandOuts([entry], "l5", "PTS", LINKS)).toEqual([]);
    expect(formStandOuts([entry], "season", "PTS", LINKS)).toEqual([]);
  });

  it("measures form on the stat it is given", () => {
    const entry = scoring(players[0], 30, 20, 20);
    // PRA adds the rebounds and assists, which stay level, so the same swing is smaller against the season.
    expect(formStandOuts([entry], "l3", "PRA", LINKS)[0]).toMatchObject({ figure: "+10.0", text: "40.0 PRA last 3 · 30.0 this season" });
  });

  it("does not treat a player with no games as averaging zero", () => {
    expect(formStandOuts([scoring(players[0], 0, 0, 0)], "l5", "PTS", LINKS)).toEqual([]);
  });
});
