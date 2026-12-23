import { expect, it } from "vitest";
import type { Game, GameStatus, Team } from "@/data/types";
import { lastFiveMatchup } from "./mockupLastFive";
import { matchupForm } from "./matchupForm";
import { standingsBeforeMatchup } from "./mockupStandings";
import { restMatchup } from "./teamRest";

const team = (id: string): Team =>
  ({ id, leagueId: "nba", abbr: id.toUpperCase(), city: "", nickname: id, fullName: id, color: "#000", logoKey: id, venue: null }) as Team;

const game = (date: string, away: string, home: string, status: GameStatus = "final"): Game =>
  ({
    id: `${away}-${home}-${date}`,
    leagueId: "nba",
    date,
    startsAt: `${date}T19:00:00-05:00`,
    status,
    away: { team: team(away), record: "", score: status === "final" ? 101 : null },
    home: { team: team(home), record: "", score: status === "final" ? 99 : null },
  }) as unknown as Game;

it("gives a game the same figures as working them out from the season", () => {
  const tonight = game("2026-12-23", "bos", "nyk", "scheduled");
  const season = [game("2026-12-19", "bos", "chi"), game("2026-12-20", "nyk", "bos"), game("2026-12-22", "chi", "nyk"), tonight];
  const conferences = { bos: "East", nyk: "East", chi: "East" } as const;
  const form = matchupForm(tonight, season, conferences);
  expect(form.lastFive).toEqual(lastFiveMatchup(tonight, season));
  expect(form.standings).toEqual(standingsBeforeMatchup(tonight, season, conferences));
  expect(form.rest).toEqual(restMatchup(tonight, season));
  expect(form.standings.away).not.toEqual(form.standings.home);
});
