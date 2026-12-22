import type { SupabaseClient } from "@supabase/supabase-js";
import type { BookId } from "./types";
import type { SavedProp, PropStat, ShotZone } from "./fixtures/nba/realGoatFeeds";
import type { SavedGameId, SavedInjury, SavedLineup, SavedLineupPlayer, SavedPlayerGame } from "./fixtures/nba/realGoat";
import type { SavedGameLine } from "./fixtures/nba/realLines";
import type { RealScheduleRow } from "./fixtures/nba/realSchedule";
import type { SavedNba } from "./savedNba";
import { readAllRows } from "./supabaseClient";

interface TeamRow {
  id: number;
  abbr: string;
  venue_id: number | null;
}
interface PlayerRow {
  id: number;
  full_name: string;
  position: string;
}
interface MapRow {
  entity_type: string;
  provider_key: string;
  entity_id: number;
}
interface FixtureRow {
  id: number;
  season_id: number;
  slug: string;
  slate_date: string;
  starts_at: string;
  status: RealScheduleRow["status"];
  away_team_id: number;
  home_team_id: number;
  away_score: number | null;
  home_score: number | null;
}
interface PlayerGameRow {
  fixture_id: number;
  player_id: number;
  team_id: number;
  min: string | number | null;
  pts: number;
  reb: number;
  ast: number;
  fgm: number | null;
  fga: number | null;
  fg3m: number | null;
  fg3a: number | null;
  ftm: number | null;
  fta: number | null;
  tov: number | null;
  pf: number | null;
}
interface LineupVersionRow {
  id: number;
  fixture_id: number;
  team_id: number;
  status: "confirmed" | "projected";
  source: "actual" | "projected";
  is_current: boolean;
}
interface LineupSlotRow {
  lineup_version_id: number;
  slot: number;
  position: string;
  player_id: number;
  starter: boolean;
}
interface MarketRow {
  id: number;
  fixture_id: number;
  market_type: string;
  team_id: number | null;
  player_id: number | null;
  stat_code: string | null;
  line_feed: string;
}
interface OfferRow {
  market_id: number;
  sportsbook_id: number;
  side: string;
  line: string | number;
  price_american: number;
}
interface BookRow {
  id: number;
  code: BookId;
}
interface StandingRow {
  team_id: number;
  season_id: number;
  conference: "East" | "West" | null;
  conference_rank: number | null;
  wins: number | null;
  losses: number | null;
  home_wins: number | null;
  home_losses: number | null;
  away_wins: number | null;
  away_losses: number | null;
}
interface AverageRow {
  season_id: number;
  team_id: number;
  category: string;
  type: string;
  stats: Record<string, number>;
}
interface AdvancedRow {
  fixture_id: number;
  player_id: number;
  team_id: number;
  game_date: string;
  pace: string | number | null;
  usage: string | number | null;
}
interface ZoneRow {
  fixture_id: number;
  player_id: number;
  team_id: number;
  game_date: string;
  zone: ShotZone;
  fgm: number;
  fga: number;
}
interface AvailabilityRow {
  player_id: number;
  status: SavedInjury["status"];
  availability_event_id: number | null;
}
interface EventRow {
  id: number;
  player_id: number;
  team_id: number;
  status: SavedInjury["status"];
  note: string | null;
  reported_at: string;
}

function num(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const next = typeof value === "number" ? value : Number(value);
  return Number.isFinite(next) ? next : null;
}

function gameId(away: string, home: string): string {
  return `${away.toLowerCase()}-${home.toLowerCase()}`;
}

function seasonYear(seasonId: number): number {
  return seasonId;
}

/** Rebuild the saved-file shapes the existing loaders already know how to read. */
export async function loadSavedNbaFromSupabase(client: SupabaseClient, revision: number): Promise<SavedNba> {
  const [
    teams,
    players,
    maps,
    fixtures,
    logs,
    versions,
    slots,
    markets,
    offers,
    books,
    standings,
    averages,
    advanced,
    zones,
    availability,
    events,
  ] = await Promise.all([
    readAllRows<TeamRow>(client, "team", "id,abbr,venue_id"),
    readAllRows<PlayerRow>(client, "player", "id,full_name,position"),
    readAllRows<MapRow>(client, "provider_entity_map", "entity_type,provider_key,entity_id"),
    readAllRows<FixtureRow>(client, "fixture", "id,season_id,slug,slate_date,starts_at,status,away_team_id,home_team_id,away_score,home_score"),
    readAllRows<PlayerGameRow>(client, "player_game", "fixture_id,player_id,team_id,min,pts,reb,ast,fgm,fga,fg3m,fg3a,ftm,fta,tov,pf"),
    readAllRows<LineupVersionRow>(client, "lineup_version", "id,fixture_id,team_id,status,source,is_current"),
    readAllRows<LineupSlotRow>(client, "lineup_slot", "lineup_version_id,slot,position,player_id,starter"),
    readAllRows<MarketRow>(client, "market", "id,fixture_id,market_type,team_id,player_id,stat_code,line_feed"),
    readAllRows<OfferRow>(client, "offer_current", "market_id,sportsbook_id,side,line,price_american"),
    readAllRows<BookRow>(client, "sportsbook", "id,code"),
    readAllRows<StandingRow>(client, "team_standing", "team_id,season_id,conference,conference_rank,wins,losses,home_wins,home_losses,away_wins,away_losses"),
    readAllRows<AverageRow>(client, "team_season_average", "season_id,team_id,category,type,stats"),
    readAllRows<AdvancedRow>(client, "player_advanced", "fixture_id,player_id,team_id,game_date,pace,usage"),
    readAllRows<ZoneRow>(client, "player_shot_zone", "fixture_id,player_id,team_id,game_date,zone,fgm,fga"),
    readAllRows<AvailabilityRow>(client, "player_availability_current", "player_id,status,availability_event_id"),
    readAllRows<EventRow>(client, "availability_event", "id,player_id,team_id,status,note,reported_at"),
  ]);

  const teamById = new Map(teams.map((team) => [team.id, team]));
  const playerById = new Map(players.map((player) => [player.id, player]));
  const vendorPlayer = new Map<number, number>();
  const vendorFixture = new Map<number, number>();
  for (const row of maps) {
    if (row.entity_type === "player") vendorPlayer.set(row.entity_id, Number(row.provider_key));
    if (row.entity_type === "fixture") vendorFixture.set(row.entity_id, Number(row.provider_key));
  }
  const fixtureById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const bookById = new Map(books.map((book) => [book.id, book.code]));

  const schedule: RealScheduleRow[] = fixtures
    .map((fixture) => {
      const away = teamById.get(fixture.away_team_id)?.abbr ?? "";
      const home = teamById.get(fixture.home_team_id)?.abbr ?? "";
      const season = seasonYear(fixture.season_id);
      return {
        date: fixture.slate_date,
        startsAt: fixture.starts_at,
        status: fixture.status,
        away,
        home,
        awayScore: fixture.away_score,
        homeScore: fixture.home_score,
        ...(season === 2026 ? {} : { season }),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.startsAt.localeCompare(b.startsAt) || a.away.localeCompare(b.away));

  const gameIds: SavedGameId[] = fixtures.flatMap((fixture) => {
    const vendorId = vendorFixture.get(fixture.id);
    const away = teamById.get(fixture.away_team_id)?.abbr;
    const home = teamById.get(fixture.home_team_id)?.abbr;
    if (vendorId === undefined || !away || !home) return [];
    const state = fixture.status === "live" ? "in_progress" : fixture.status;
    return [{ vendorId, date: fixture.slate_date, away, home, season: fixture.season_id, state }];
  });

  const playerGames: SavedPlayerGame[] = logs.flatMap((row) => {
    const fixture = fixtureById.get(row.fixture_id);
    const player = playerById.get(row.player_id);
    const vendorId = vendorPlayer.get(row.player_id);
    const team = teamById.get(row.team_id)?.abbr;
    const away = fixture ? teamById.get(fixture.away_team_id)?.abbr : undefined;
    const home = fixture ? teamById.get(fixture.home_team_id)?.abbr : undefined;
    if (!fixture || !player || vendorId === undefined || !team || !away || !home) return [];
    return [{
      season: fixture.season_id,
      date: fixture.slate_date,
      away,
      home,
      team,
      playerId: vendorId,
      name: player.full_name,
      position: player.position,
      min: num(row.min),
      pts: row.pts,
      reb: row.reb,
      ast: row.ast,
      fgm: row.fgm,
      fga: row.fga,
      fg3m: row.fg3m,
      fg3a: row.fg3a,
      ftm: row.ftm,
      fta: row.fta,
      tov: row.tov,
      pf: row.pf,
    }];
  });

  const slotsByVersion = new Map<number, LineupSlotRow[]>();
  for (const slot of slots) {
    const list = slotsByVersion.get(slot.lineup_version_id) ?? [];
    list.push(slot);
    slotsByVersion.set(slot.lineup_version_id, list);
  }
  const currentVersions = versions.filter((version) => version.is_current);
  const lineupByGame = new Map<string, SavedLineup>();
  for (const version of currentVersions) {
    const fixture = fixtureById.get(version.fixture_id);
    if (!fixture) continue;
    const away = teamById.get(fixture.away_team_id)?.abbr;
    const home = teamById.get(fixture.home_team_id)?.abbr;
    if (!away || !home) continue;
    const key = `${fixture.slate_date}|${away}|${home}`;
    const lineup = lineupByGame.get(key) ?? {
      date: fixture.slate_date,
      away,
      home,
      source: version.source,
      lineupStatus: version.status,
      awayPlayers: [],
      homePlayers: [],
    };
    const side = version.team_id === fixture.away_team_id ? "awayPlayers" : "homePlayers";
    const people: SavedLineupPlayer[] = (slotsByVersion.get(version.id) ?? [])
      .sort((a, b) => a.slot - b.slot)
      .flatMap((slot) => {
        const vendorId = vendorPlayer.get(slot.player_id);
        const player = playerById.get(slot.player_id);
        if (vendorId === undefined || !player) return [];
        return [{ playerId: vendorId, name: player.full_name, position: slot.position, starter: slot.starter }];
      });
    lineup[side] = people;
    lineup.source = version.source;
    lineup.lineupStatus = version.status;
    lineupByGame.set(key, lineup);
  }

  const offersByMarket = new Map<number, OfferRow[]>();
  for (const offer of offers) {
    const list = offersByMarket.get(offer.market_id) ?? [];
    list.push(offer);
    offersByMarket.set(offer.market_id, list);
  }

  function linesFor(feed: string): SavedGameLine[] {
    const byGame = new Map<string, SavedGameLine>();
    for (const market of markets) {
      if (market.line_feed !== feed || market.market_type === "player_prop") continue;
      const fixture = fixtureById.get(market.fixture_id);
      if (!fixture) continue;
      const away = teamById.get(fixture.away_team_id)?.abbr;
      const home = teamById.get(fixture.home_team_id)?.abbr;
      if (!away || !home) continue;
      const key = `${fixture.slate_date}|${gameId(away, home)}`;
      const line = byGame.get(key) ?? {
        id: gameId(away, home),
        date: fixture.slate_date,
        book: "FD" as BookId,
        spread: { away: { line: null, price: 0 }, home: { line: null, price: 0 } },
        moneyline: { away: { line: null, price: 0 }, home: { line: null, price: 0 } },
        total: { over: { line: null, price: 0 }, under: { line: null, price: 0 } },
      };
      for (const offer of offersByMarket.get(market.id) ?? []) {
        const book = bookById.get(offer.sportsbook_id);
        if (book) line.book = book;
        const price = offer.price_american;
        const points = num(offer.line);
        if (market.market_type === "spread" && offer.side === "away") line.spread.away = { line: points, price };
        if (market.market_type === "spread" && offer.side === "home") line.spread.home = { line: points, price };
        if (market.market_type === "moneyline" && offer.side === "away") line.moneyline.away = { line: null, price };
        if (market.market_type === "moneyline" && offer.side === "home") line.moneyline.home = { line: null, price };
        if (market.market_type === "total" && offer.side === "over") line.total.over = { line: points, price };
        if (market.market_type === "total" && offer.side === "under") line.total.under = { line: points, price };
      }
      byGame.set(key, line);
    }
    return [...byGame.values()];
  }

  const props: SavedProp[] = markets.flatMap((market) => {
    if (market.market_type !== "player_prop" || !market.player_id || !market.stat_code) return [];
    const fixture = fixtureById.get(market.fixture_id);
    const vendorGameId = vendorFixture.get(market.fixture_id);
    const vendorPlayerId = vendorPlayer.get(market.player_id);
    const away = fixture ? teamById.get(fixture.away_team_id)?.abbr : undefined;
    const home = fixture ? teamById.get(fixture.home_team_id)?.abbr : undefined;
    if (!fixture || vendorGameId === undefined || vendorPlayerId === undefined || !away || !home) return [];
    const sides = offersByMarket.get(market.id) ?? [];
    const over = sides.find((side) => side.side === "over");
    const under = sides.find((side) => side.side === "under");
    if (!over || !under) return [];
    return [{
      vendorGameId,
      date: fixture.slate_date,
      away,
      home,
      playerId: vendorPlayerId,
      stat: market.stat_code as PropStat,
      line: num(over.line) ?? 0,
      over: over.price_american,
      under: under.price_american,
    }];
  });

  const eventById = new Map(events.map((event) => [event.id, event]));
  const injuryEntries: SavedInjury[] = availability.flatMap((row) => {
    const player = playerById.get(row.player_id);
    const vendorId = vendorPlayer.get(row.player_id);
    const event = row.availability_event_id ? eventById.get(row.availability_event_id) : undefined;
    const team = event ? teamById.get(event.team_id)?.abbr : undefined;
    if (!player || vendorId === undefined || !team) return [];
    return [{
      playerId: vendorId,
      name: player.full_name,
      team,
      position: player.position,
      status: row.status,
      description: event?.note ?? "",
    }];
  });
  const savedAt = events.map((event) => event.reported_at).sort().at(-1) ?? null;

  return {
    revision,
    schedule,
    lines: linesFor("odds"),
    bdlLines: linesFor("bdl"),
    logs: playerGames,
    lineups: [...lineupByGame.values()],
    injuries: { savedAt, entries: injuryEntries },
    props,
    zones: zones.flatMap((row) => {
      const fixture = fixtureById.get(row.fixture_id);
      const vendorId = vendorPlayer.get(row.player_id);
      const team = teamById.get(row.team_id)?.abbr;
      if (!fixture || vendorId === undefined || !team) return [];
      return [{ season: fixture.season_id, date: row.game_date, team, playerId: vendorId, zone: row.zone, fgm: row.fgm, fga: row.fga }];
    }),
    averages: averages.flatMap((row) => {
      const team = teamById.get(row.team_id)?.abbr;
      if (!team) return [];
      return [{ season: row.season_id, category: row.category, type: row.type, team, stats: row.stats }];
    }),
    advanced: advanced.flatMap((row) => {
      const fixture = fixtureById.get(row.fixture_id);
      const vendorId = vendorPlayer.get(row.player_id);
      const team = teamById.get(row.team_id)?.abbr;
      if (!fixture || vendorId === undefined || !team) return [];
      return [{ season: fixture.season_id, date: row.game_date, team, playerId: vendorId, pace: num(row.pace), usage: num(row.usage) }];
    }),
    standings: standings.flatMap((row) => {
      const team = teamById.get(row.team_id)?.abbr;
      if (!team || !row.conference) return [];
      return [{
        abbr: team,
        conference: row.conference,
        conferenceRank: row.conference_rank,
        wins: row.wins,
        losses: row.losses,
        home: row.home_wins === null || row.home_losses === null ? null : { wins: row.home_wins, losses: row.home_losses },
        road: row.away_wins === null || row.away_losses === null ? null : { wins: row.away_wins, losses: row.away_losses },
        season: row.season_id,
      }];
    }),
    gameIds,
  };
}
