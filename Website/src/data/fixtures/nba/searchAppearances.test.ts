import { describe, expect, it } from "vitest";
import { PLAYER_ALIASES, TEAM_ALIASES } from "@/lib/search/aliases";
import { unpackAppearances } from "@/lib/search/searchTarget";
import { rosterIds } from "./realRoster";
import { loadRealMatchups, loadRealResearchInput, savedPlayerNightDates } from "./realResearchLoad";
import { loadRealGames } from "./realSchedule";
import { loadSearchAppearances } from "./searchAppearances";
import { loadSearchPlayers } from "./searchPlayers";
import { NBA_TEAMS } from "./teams";
import { savedNba } from "../../savedNba";

describe("search appearances", () => {
  it("lists the same players the night's rosters do", () => {
    const nights = [...savedPlayerNightDates()].sort();
    const games = loadRealGames().filter((game) => [nights[0], nights[Math.floor(nights.length / 2)], nights.at(-1)].includes(game.date));
    const listed = loadRealMatchups(games).map(({ rosters }) =>
      [...new Set([rosters.away, rosters.home].flatMap((side) => [...side.starters, ...side.bench]).map((entry) => entry.player.id))].sort(),
    );
    expect(listed.flat().length).toBeGreaterThan(0);
    expect(rosterIds(games, loadRealResearchInput()).map((ids) => [...ids].sort())).toEqual(listed);
  });

  it("keeps only games on Players nights, for players the search knows", () => {
    const { games, players } = unpackAppearances(loadSearchAppearances());
    const nights = savedPlayerNightDates();
    const known = new Set(loadSearchPlayers().map((player) => player.id));
    expect(games.length).toBeGreaterThan(0);
    expect(games.every((game) => nights.has(game.date))).toBe(true);
    expect([...players.keys()].filter((id) => !known.has(id))).toEqual([]);
  });

  it("lists a rostered teammate with no lineup seat, prop or mark on a scheduled night", () => {
    const input = loadRealResearchInput();
    const saved = savedNba();
    const nights = savedPlayerNightDates();
    const games = loadRealGames().filter((game) => game.status === "scheduled" && nights.has(game.date));
    const found = games.flatMap((game, index) => {
      const ids = rosterIds([game], input)[0] ?? [];
      const lineup = input.index.lineups.get(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`);
      const seated = new Set([...(lineup?.awayPlayers ?? []), ...(lineup?.homePlayers ?? [])].map((row) => input.index.slugs.get(row.playerId)));
      const posted = new Set(saved.props.filter((prop) => prop.date === game.date && prop.away === game.away.team.abbr && prop.home === game.home.team.abbr).map((prop) => input.index.slugs.get(prop.playerId)));
      const marked = new Set(saved.injuries.entries.map((entry) => input.index.slugs.get(entry.playerId)));
      return saved.rosters.flatMap((row) => {
        if (row.team !== game.away.team.abbr && row.team !== game.home.team.abbr) return [];
        const slug = input.index.slugs.get(row.playerId);
        if (!slug || seated.has(slug) || posted.has(slug) || marked.has(slug) || !ids.includes(slug)) return [];
        return [{ game, slug, index }];
      });
    });
    expect(found.length).toBeGreaterThan(0);
    const { players } = unpackAppearances(loadSearchAppearances());
    expect(players.get(found[0]!.slug)?.games.length).toBeGreaterThan(0);
  });
});

describe("nicknames", () => {
  it("belong to saved players", () => {
    const names = new Set(loadSearchPlayers().map((player) => player.name));
    expect(Object.keys(PLAYER_ALIASES).filter((name) => !names.has(name))).toEqual([]);
  });

  it("cover every club", () => {
    expect(NBA_TEAMS.filter((team) => !TEAM_ALIASES[team.fullName]).map((team) => team.fullName)).toEqual([]);
  });
});
