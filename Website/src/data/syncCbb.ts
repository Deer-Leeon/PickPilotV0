import type { SupabaseClient } from "@supabase/supabase-js";
import type { PricedSide } from "./closingPrices";
import { CBB } from "./fixtures/cbb/league";
import type { SavedCbbOdds } from "./fixtures/cbb/savedCbb";
import type { SavedCbb } from "./savedCbbLoad";
import { readAllRows, readRowsIn } from "./supabaseClient";

export const CBB_LEAGUE_ID = 2;
export const CBB_SEASON_ID = 12026;
export const CBB_PROVIDER_ID = 3;
const BOOK_ID: Record<string, number> = { FD: 1, DK: 2, MGM: 3, CZR: 4, PIN: 5 };

function gameKey(date: string, away: string, home: string): string {
  return `${date}|${away}|${home}`;
}

async function upsertChunks(client: SupabaseClient, table: string, rows: Record<string, unknown>[], onConflict: string): Promise<void> {
  for (let index = 0; index < rows.length; index += 500) {
    const chunk = rows.slice(index, index + 500);
    if (chunk.length === 0) continue;
    const { error } = await client.from(table).upsert(chunk, { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

async function insertChunks(client: SupabaseClient, table: string, rows: Record<string, unknown>[]): Promise<void> {
  for (let index = 0; index < rows.length; index += 500) {
    const chunk = rows.slice(index, index + 500);
    if (chunk.length === 0) continue;
    const { error } = await client.from(table).insert(chunk);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

function slugify(name: string): string {
  const slug = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || "player";
}

function namesOf(full: string): { first: string; last: string; suffix: string | null } {
  const parts = full.trim().split(/\s+/);
  const suffix = parts.length > 1 && /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(parts.at(-1) ?? "") ? parts.pop() ?? null : null;
  const last = parts.pop() ?? full;
  return { first: parts.join(" ") || last, last, suffix };
}

function matchupPosition(position: string): string {
  if (position === "PG" || position === "SG" || position === "SF" || position === "PF" || position === "C") return position;
  if (position === "G" || position === "G-F") return "SG";
  return "SF";
}

function positionGroup(position: string): string {
  if (position === "PG" || position === "SG" || position === "G") return "guards";
  if (position === "C" || position === "C-F" || position === "F-C") return "bigs";
  return "wings";
}

interface Maps {
  teamId: Map<string, number>;
  playerId: Map<string, number>;
  fixtureId: Map<string, number>;
}

async function ensureLeague(client: SupabaseClient): Promise<void> {
  const league = await client.from("league").upsert({
    id: CBB_LEAGUE_ID,
    slug: "cbb",
    name: CBB.name,
    sport: "basketball",
    team_count: CBB.teamCount,
    timezone: "America/New_York",
    is_active: true,
    sort_order: 2,
  });
  if (league.error) throw new Error(league.error.message);
  const season = await client.from("season").upsert({
    id: CBB_SEASON_ID,
    league_id: CBB_LEAGUE_ID,
    label: "2026-27",
    short_label: "'26-'27",
    is_current: true,
  });
  if (season.error) throw new Error(season.error.message);
  const provider = await client.from("provider").upsert({ id: CBB_PROVIDER_ID, code: "balldontlie_ncaab", name: "BallDontLie NCAAB" });
  if (provider.error) throw new Error(provider.error.message);
}

async function ensureTeams(client: SupabaseClient, saved: SavedCbb): Promise<Map<string, number>> {
  await upsertChunks(
    client,
    "team",
    saved.teams.map((team) => ({
      league_id: CBB_LEAGUE_ID,
      slug: team.id,
      abbr: team.abbr,
      city: team.city,
      nickname: team.nickname,
      full_name: team.fullName,
      primary_color: team.color,
      logo_key: `cbb:${team.id}`,
      conference: saved.standings.find((row) => row.team === team.id)?.conference ?? team.conference,
      is_active: true,
    })),
    "league_id,slug",
  );
  const teams = await readAllRows<{ id: number; slug: string }>(client, "team", "id,slug", ["league_id", CBB_LEAGUE_ID]);
  return new Map(teams.map((team) => [team.slug, team.id]));
}

async function ensurePlayers(client: SupabaseClient, saved: SavedCbb, maps: Maps): Promise<void> {
  const people = new Map<string, { name: string; position: string; team: string; date: string }>();
  for (const row of saved.logs) {
    const have = people.get(row.playerId);
    if (!have || row.date >= have.date) people.set(row.playerId, { name: row.name, position: row.position, team: row.team, date: row.date });
  }
  const missing = [...people.entries()].filter(([vendorId]) => !maps.playerId.has(vendorId));
  if (missing.length === 0) return;
  const rows = missing.map(([vendorId, person]) => {
    const names = namesOf(person.name);
    return {
      vendorId,
      row: {
        league_id: CBB_LEAGUE_ID,
        slug: `${slugify(person.name)}-${vendorId}`,
        first_name: names.first,
        last_name: names.last,
        full_name: person.name,
        suffix: names.suffix,
        position: person.position || "F",
        matchup_position: matchupPosition(person.position),
        position_group: positionGroup(person.position),
        current_team_id: maps.teamId.get(person.team) ?? null,
        is_active: true,
      },
    };
  });
  for (let index = 0; index < rows.length; index += 500) {
    const chunk = rows.slice(index, index + 500);
    const created = await client.from("player").insert(chunk.map((entry) => entry.row)).select("id,slug");
    if (created.error) throw new Error(created.error.message);
    const idBySlug = new Map((created.data ?? []).map((player) => [player.slug as string, player.id as number]));
    await insertChunks(
      client,
      "provider_entity_map",
      chunk.flatMap((entry) => {
        const id = idBySlug.get(entry.row.slug);
        if (id === undefined) return [];
        maps.playerId.set(entry.vendorId, id);
        return [{ provider_id: CBB_PROVIDER_ID, entity_type: "player", provider_key: entry.vendorId, entity_id: id, confidence: "exact" }];
      }),
    );
  }
}

async function loadMaps(client: SupabaseClient, saved: SavedCbb): Promise<Maps> {
  const teamId = await ensureTeams(client, saved);
  const mapped = await readAllRows<{ entity_type: string; provider_key: string; entity_id: number }>(client, "provider_entity_map", "entity_type,provider_key,entity_id", ["provider_id", CBB_PROVIDER_ID]);
  const playerId = new Map<string, number>();
  for (const row of mapped) {
    if (row.entity_type === "player") playerId.set(row.provider_key, row.entity_id);
  }
  return { teamId, playerId, fixtureId: new Map() };
}

async function syncFixtures(client: SupabaseClient, saved: SavedCbb, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "fixture",
    saved.games.flatMap((row) => {
      const away = maps.teamId.get(row.away);
      const home = maps.teamId.get(row.home);
      if (!away || !home) return [];
      return [{
        league_id: CBB_LEAGUE_ID,
        season_id: CBB_SEASON_ID,
        slug: `${row.away}-${row.home}`,
        slate_date: row.date,
        starts_at: row.startsAt,
        status: row.status,
        away_team_id: away,
        home_team_id: home,
        away_score: row.status === "final" || row.status === "live" ? row.awayScore : null,
        home_score: row.status === "final" || row.status === "live" ? row.homeScore : null,
        is_neutral_site: row.neutral,
        away_halves: row.awayHalves,
        home_halves: row.homeHalves,
        source_updated_at: new Date().toISOString(),
      }];
    }),
    "league_id,season_id,slate_date,slug",
  );
  const nights = [...new Set(saved.games.map((game) => game.date))];
  const fixtures = await readRowsIn<{ id: number; slate_date: string; away_team_id: number; home_team_id: number }>(
    client,
    "fixture",
    "id,slate_date,away_team_id,home_team_id",
    "slate_date",
    nights,
    ["league_id", CBB_LEAGUE_ID],
  );
  const slugById = new Map([...maps.teamId].map(([slug, id]) => [id, slug]));
  for (const fixture of fixtures) {
    const away = slugById.get(fixture.away_team_id);
    const home = slugById.get(fixture.home_team_id);
    if (!away || !home) continue;
    maps.fixtureId.set(gameKey(fixture.slate_date, away, home), fixture.id);
  }
}

async function syncGameIds(client: SupabaseClient, saved: SavedCbb, maps: Maps): Promise<void> {
  const byId = new Map(saved.games.map((game) => [game.id, game]));
  const existing = await readAllRows<{ entity_type: string; provider_key: string }>(client, "provider_entity_map", "entity_type,provider_key", ["provider_id", CBB_PROVIDER_ID]);
  const have = new Set(existing.filter((row) => row.entity_type === "fixture").map((row) => row.provider_key));
  await insertChunks(
    client,
    "provider_entity_map",
    saved.gameIds.flatMap((row) => {
      if (have.has(row.vendorId)) return [];
      const game = byId.get(row.id);
      if (!game) return [];
      const fixture = maps.fixtureId.get(gameKey(game.date, game.away, game.home));
      if (!fixture) return [];
      return [{ provider_id: CBB_PROVIDER_ID, entity_type: "fixture", provider_key: row.vendorId, entity_id: fixture, confidence: "exact" }];
    }),
  );
}

async function syncTeamGames(client: SupabaseClient, saved: SavedCbb, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "team_game",
    saved.games.flatMap((row) => {
      if (row.status !== "final" && row.status !== "live") return [];
      const fixture = maps.fixtureId.get(gameKey(row.date, row.away, row.home));
      const away = maps.teamId.get(row.away);
      const home = maps.teamId.get(row.home);
      if (!fixture || !away || !home) return [];
      return [
        { fixture_id: fixture, team_id: away, opponent_team_id: home, game_date: row.date, is_home: row.neutral === true ? false : false, pts: row.awayScore, pts_allowed: row.homeScore, won: row.awayScore !== null && row.homeScore !== null ? row.awayScore > row.homeScore : null },
        { fixture_id: fixture, team_id: home, opponent_team_id: away, game_date: row.date, is_home: row.neutral === true ? false : true, pts: row.homeScore, pts_allowed: row.awayScore, won: row.awayScore !== null && row.homeScore !== null ? row.homeScore > row.awayScore : null },
      ];
    }),
    "fixture_id,team_id",
  );
}

async function syncLogs(client: SupabaseClient, saved: SavedCbb, maps: Maps): Promise<void> {
  const games = new Map(saved.games.map((game) => [game.id, game]));
  await upsertChunks(
    client,
    "player_game",
    saved.logs.flatMap((row) => {
      if (row.pts === null || row.reb === null || row.ast === null) return [];
      const game = games.get(row.gameId);
      if (!game) return [];
      const fixture = maps.fixtureId.get(gameKey(game.date, game.away, game.home));
      const player = maps.playerId.get(row.playerId);
      const team = maps.teamId.get(row.team);
      const opponent = maps.teamId.get(row.team === game.away ? game.home : game.away);
      if (!fixture || !player || !team || !opponent) return [];
      return [{
        fixture_id: fixture,
        player_id: player,
        team_id: team,
        opponent_team_id: opponent,
        game_date: row.date,
        is_home: row.team === game.home && game.neutral !== true,
        min: row.min,
        pts: row.pts,
        reb: row.reb,
        ast: row.ast,
        fgm: row.fgm,
        fga: row.fga,
        fg3m: row.fg3m,
        started: row.starter,
      }];
    }),
    "fixture_id,player_id",
  );
  await upsertChunks(
    client,
    "participation",
    saved.logs.flatMap((row) => {
      const game = games.get(row.gameId);
      if (!game) return [];
      const fixture = maps.fixtureId.get(gameKey(game.date, game.away, game.home));
      const player = maps.playerId.get(row.playerId);
      const team = maps.teamId.get(row.team);
      if (!fixture || !player || !team) return [];
      return [{ fixture_id: fixture, player_id: player, team_id: team, status: row.min !== null && row.min > 0 ? "played" : "dnp_coach" }];
    }),
    "fixture_id,player_id",
  );
}

async function syncStandings(client: SupabaseClient, saved: SavedCbb, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "team_standing",
    saved.standings.flatMap((row) => {
      const team = maps.teamId.get(row.team);
      if (!team) return [];
      return [{
        team_id: team,
        season_id: CBB_SEASON_ID,
        conference: row.conference,
        conference_rank: row.conferenceRank,
        wins: row.wins,
        losses: row.losses,
        home_wins: row.home?.wins ?? null,
        home_losses: row.home?.losses ?? null,
        away_wins: row.road?.wins ?? null,
        away_losses: row.road?.losses ?? null,
      }];
    }),
    "team_id,season_id",
  );
}

async function ensureGameMarket(client: SupabaseClient, fixture: number, type: string, feed: string): Promise<number> {
  const existing = await client.from("market").select("id").eq("fixture_id", fixture).eq("market_type", type).eq("line_feed", feed).maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  if (existing.data?.id) return existing.data.id as number;
  const created = await client.from("market").insert({ fixture_id: fixture, market_type: type, line_feed: feed }).select("id").single();
  if (created.error || !created.data) throw new Error(created.error?.message ?? "market insert failed");
  return created.data.id as number;
}

async function syncOdds(client: SupabaseClient, odds: readonly SavedCbbOdds[], games: SavedCbb["games"], maps: Maps, feed: "bdl" | "opening"): Promise<void> {
  const byId = new Map(games.map((game) => [game.id, game]));
  const offers: Record<string, unknown>[] = [];
  for (const line of odds) {
    const game = byId.get(line.gameId);
    const book = BOOK_ID[line.book];
    if (!game || !book) continue;
    const fixture = maps.fixtureId.get(gameKey(game.date, game.away, game.home));
    if (!fixture) continue;
    for (const market of cbbMarkets(line)) {
      const marketId = await ensureGameMarket(client, fixture, market.type, feed);
      for (const side of market.sides) {
        offers.push(offerRow(marketId, book, side));
      }
    }
  }
  await upsertChunks(client, "offer_current", offers, "market_id,sportsbook_id,side,line");
}

function offerRow(marketId: number, book: number, side: PricedSide): Record<string, unknown> {
  return { market_id: marketId, sportsbook_id: book, side: side.side, line: side.line, price_american: side.price, is_primary: true };
}

function postedSide(name: string, side: { line: number | null; price: number | null }, moneyline = false): PricedSide | null {
  if (side.price === null) return null;
  return { side: name, line: moneyline ? 0 : (side.line ?? 0), price: side.price };
}

function cbbMarkets(line: SavedCbbOdds): { type: string; sides: PricedSide[] }[] {
  return [
    { type: "spread", sides: [postedSide("away", line.spread.away), postedSide("home", line.spread.home)].flatMap((side) => (side ? [side] : [])) },
    { type: "moneyline", sides: [postedSide("away", line.moneyline.away, true), postedSide("home", line.moneyline.home, true)].flatMap((side) => (side ? [side] : [])) },
    { type: "total", sides: [postedSide("over", line.total.over), postedSide("under", line.total.under)].flatMap((side) => (side ? [side] : [])) },
  ].filter((market) => market.sides.length > 0);
}

/**
 * Seed college tables when they are empty, or write the rows that changed.
 * NBA rows stay on league 1. The website does not read these tables.
 */
export async function syncSavedCbb(client: SupabaseClient, saved: SavedCbb, changed: SavedCbb): Promise<{ seeded: boolean }> {
  await ensureLeague(client);
  const fixtures = await client.from("fixture").select("id").eq("league_id", CBB_LEAGUE_ID).limit(1);
  if (fixtures.error) throw new Error(fixtures.error.message);
  const seeded = fixtures.data.length === 0;
  const source = seeded ? saved : changed;
  const maps = await loadMaps(client, saved);
  await ensurePlayers(client, source, maps);
  await syncFixtures(client, source, maps);
  await syncGameIds(client, source, maps);
  await syncTeamGames(client, source, maps);
  await syncLogs(client, source, maps);
  if (source.standings.length > 0) await syncStandings(client, source, maps);
  await syncOdds(client, source.odds, saved.games, maps, "bdl");
  await syncOdds(client, source.openingOdds, saved.games, maps, "opening");
  return { seeded };
}
