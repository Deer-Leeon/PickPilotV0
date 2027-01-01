import type { SupabaseClient } from "@supabase/supabase-js";
import { isCoreStat } from "../lib/research/stats";
import { gameStats, statRows } from "./statRows";
import { lineGame, lineMarkets, moveTime, pricedGame, propFeed, propGame, propSides, type PricedSide } from "./closingPrices";
import type { SavedGameLine } from "./fixtures/nba/realLines";
import { seedNbaDatabase } from "./publishNba";
import type { SavedNba } from "./savedNba";
import { BOOK_ROW_ID, propBookRowId, sportsbookRows } from "./sportsbookRows";
import { readAllRows, readRowsIn } from "./supabaseClient";
import { tableNeeds, withClosingLookups, type TableNeeds } from "./tableNeeds";

const BOOK_ID: Record<string, number> = BOOK_ROW_ID;

function gameKey(season: number, date: string, away: string, home: string): string {
  return `${season}|${date}|${away}|${home}`;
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

/** The database ids of the teams, and of the players and games the changed rows name. */
interface Maps {
  teamId: Map<string, number>;
  playerId: Map<number, number>;
  fixtureId: Map<string, number>;
  fixtureStart: Map<number, { status: string; startsAt: string }>;
  /** Vendor game ids that already name a fixture. */
  mappedGames: Set<string>;
}

/** The teams, and the ids of the players and games the changed rows name. The games themselves come from `loadFixtures`. */
async function loadIds(client: SupabaseClient, needs: TableNeeds): Promise<Maps> {
  const [teams, ids] = await Promise.all([
    readAllRows<{ id: number; abbr: string }>(client, "team", "id,abbr", ["league_id", 1]),
    readRowsIn<{ entity_type: string; provider_key: string; entity_id: number }>(client, "provider_entity_map", "entity_type,provider_key,entity_id", "provider_key", needs.vendorIds, ["provider_id", 1]),
  ]);
  const playerId = new Map<number, number>();
  const mappedGames = new Set<string>();
  // A player and a game can share a number, so the type decides which one a row is.
  for (const row of ids) {
    if (row.entity_type === "fixture") mappedGames.add(row.provider_key);
    if (row.entity_type === "player") playerId.set(Number(row.provider_key), row.entity_id);
  }
  return { teamId: new Map(teams.map((team) => [team.abbr, team.id])), playerId, fixtureId: new Map(), fixtureStart: new Map(), mappedGames };
}

/** Every game on the changed nights. Read after the schedule is written, so new games and new statuses are in it. */
async function loadFixtures(client: SupabaseClient, needs: TableNeeds, maps: Maps): Promise<void> {
  const fixtures = await readRowsIn<{ id: number; season_id: number; slate_date: string; away_team_id: number; home_team_id: number; status: string; starts_at: string }>(
    client,
    "fixture",
    "id,season_id,slate_date,away_team_id,home_team_id,status,starts_at",
    "slate_date",
    needs.nights,
    ["league_id", 1],
  );
  const abbrById = new Map([...maps.teamId].map(([abbr, id]) => [id, abbr]));
  for (const fixture of fixtures) {
    const away = abbrById.get(fixture.away_team_id);
    const home = abbrById.get(fixture.home_team_id);
    if (!away || !home) continue;
    maps.fixtureId.set(gameKey(fixture.season_id, fixture.slate_date, away, home), fixture.id);
    maps.fixtureStart.set(fixture.id, { status: fixture.status, startsAt: fixture.starts_at });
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

async function ensurePlayers(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  const people = new Map<number, { name: string; position: string; team: string; date: string }>();
  const remember = (id: number, name: string, position: string, team: string, date: string) => {
    const have = people.get(id);
    if (!have || date >= have.date) people.set(id, { name, position, team, date });
  };
  for (const row of saved.logs) remember(row.playerId, row.name, row.position, row.team, row.date);
  for (const lineup of saved.lineups) {
    for (const player of lineup.awayPlayers) remember(player.playerId, player.name, player.position, lineup.away, lineup.date);
    for (const player of lineup.homePlayers) remember(player.playerId, player.name, player.position, lineup.home, lineup.date);
  }
  for (const entry of saved.injuries.entries) remember(entry.playerId, entry.name, entry.position, entry.team, "9999");
  for (const row of saved.rosters) remember(row.playerId, row.name, row.position, row.team, "9999");

  const missing = [...people.entries()].filter(([vendorId]) => !maps.playerId.has(vendorId));
  if (missing.length === 0) return;

  const existing = await readAllRows<{ slug: string }>(client, "player", "slug", ["league_id", 1]);
  const taken = new Set(existing.map((row) => row.slug));
  const rows = missing.map(([vendorId, person]) => {
    const names = namesOf(person.name);
    let slug = slugify(person.name);
    if (taken.has(slug)) slug = `${slug}-${vendorId}`;
    taken.add(slug);
    return {
      vendorId,
      row: {
        league_id: 1,
        slug,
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
  const created = await client.from("player").insert(rows.map((entry) => entry.row)).select("id,slug");
  if (created.error) throw new Error(created.error.message);
  const idBySlug = new Map((created.data ?? []).map((player) => [player.slug as string, player.id as number]));
  await insertChunks(
    client,
    "provider_entity_map",
    rows.flatMap((entry) => {
      const id = idBySlug.get(entry.row.slug);
      if (id === undefined) return [];
      maps.playerId.set(entry.vendorId, id);
      return [{ provider_id: 1, entity_type: "player", provider_key: String(entry.vendorId), entity_id: id, confidence: "exact" }];
    }),
  );
}

async function syncGameIds(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  await insertChunks(
    client,
    "provider_entity_map",
    saved.gameIds.flatMap((game) => {
      if (maps.mappedGames.has(String(game.vendorId))) return [];
      const fixture = maps.fixtureId.get(gameKey(game.season, game.date, game.away, game.home));
      if (!fixture) return [];
      return [{ provider_id: 1, entity_type: "fixture", provider_key: String(game.vendorId), entity_id: fixture, confidence: "exact" }];
    }),
  );
}

async function syncFixtures(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "fixture",
    saved.schedule.flatMap((row) => {
      const away = maps.teamId.get(row.away);
      const home = maps.teamId.get(row.home);
      if (!away || !home) return [];
      return [{
        league_id: 1,
        season_id: row.season ?? 2026,
        slug: `${row.away.toLowerCase()}-${row.home.toLowerCase()}`,
        slate_date: row.date,
        starts_at: row.startsAt,
        status: row.status,
        away_team_id: away,
        home_team_id: home,
        away_score: row.status === "final" || row.status === "live" ? row.awayScore : null,
        home_score: row.status === "final" || row.status === "live" ? row.homeScore : null,
        source_updated_at: new Date().toISOString(),
      }];
    }),
    "league_id,season_id,slate_date,slug",
  );
}

async function syncTeamGames(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "team_game",
    saved.schedule.flatMap((row) => {
      if (row.status !== "final" && row.status !== "live") return [];
      const fixture = maps.fixtureId.get(gameKey(row.season ?? 2026, row.date, row.away, row.home));
      const away = maps.teamId.get(row.away);
      const home = maps.teamId.get(row.home);
      if (!fixture || !away || !home) return [];
      return [
        { fixture_id: fixture, team_id: away, opponent_team_id: home, game_date: row.date, is_home: false, pts: row.awayScore, pts_allowed: row.homeScore, won: row.awayScore !== null && row.homeScore !== null ? row.awayScore > row.homeScore : null },
        { fixture_id: fixture, team_id: home, opponent_team_id: away, game_date: row.date, is_home: true, pts: row.homeScore, pts_allowed: row.awayScore, won: row.awayScore !== null && row.homeScore !== null ? row.homeScore > row.awayScore : null },
      ];
    }),
    "fixture_id,team_id",
  );
}

async function syncLogs(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "player_game",
    saved.logs.flatMap((row) => {
      const fixture = maps.fixtureId.get(gameKey(row.season, row.date, row.away, row.home));
      const player = maps.playerId.get(row.playerId);
      const team = maps.teamId.get(row.team);
      const opponent = maps.teamId.get(row.team === row.away ? row.home : row.away);
      if (!fixture || !player || !team || !opponent) return [];
      return [{
        fixture_id: fixture, player_id: player, team_id: team, opponent_team_id: opponent, game_date: row.date, is_home: row.team === row.home,
        min: row.min, pts: row.pts, reb: row.reb, ast: row.ast, fgm: row.fgm, fga: row.fga, fg3m: row.fg3m, fg3a: row.fg3a, ftm: row.ftm, fta: row.fta, tov: row.tov, pf: row.pf, stats: gameStats(row),
      }];
    }),
    "fixture_id,player_id",
  );
  await upsertChunks(
    client,
    "participation",
    saved.logs.flatMap((row) => {
      const fixture = maps.fixtureId.get(gameKey(row.season, row.date, row.away, row.home));
      const player = maps.playerId.get(row.playerId);
      const team = maps.teamId.get(row.team);
      if (!fixture || !player || !team) return [];
      return [{ fixture_id: fixture, player_id: player, team_id: team, status: row.min !== null && row.min > 0 ? "played" : "dnp_coach" }];
    }),
    "fixture_id,player_id",
  );
}

async function syncLineups(client: SupabaseClient, changed: SavedNba, saved: SavedNba, maps: Maps): Promise<void> {
  if (changed.lineups.length === 0) return;
  const nights = new Set(changed.lineups.map((lineup) => lineup.date));
  const fixtures = fixturesOn(maps, nights);
  const versions = await readRowsIn<{ id: number; fixture_id: number; team_id: number; version: number; is_current: boolean; status: string; source: string }>(
    client,
    "lineup_version",
    "id,fixture_id,team_id,version,is_current,status,source",
    "fixture_id",
    fixtures,
  );
  const slots = await readRowsIn<{ lineup_version_id: number; slot: number; player_id: number; starter: boolean; position: string }>(
    client,
    "lineup_slot",
    "lineup_version_id,slot,player_id,starter,position",
    "lineup_version_id",
    versions.filter((version) => version.is_current).map((version) => version.id),
  );
  const current = new Map<string, (typeof versions)[number]>();
  const maxVersion = new Map<string, number>();
  for (const version of versions) {
    const key = `${version.fixture_id}|${version.team_id}`;
    maxVersion.set(key, Math.max(maxVersion.get(key) ?? 0, version.version));
    if (version.is_current) current.set(key, version);
  }
  const slotsByVersion = new Map<number, typeof slots>();
  for (const slot of slots) {
    const list = slotsByVersion.get(slot.lineup_version_id) ?? [];
    list.push(slot);
    slotsByVersion.set(slot.lineup_version_id, list);
  }

  for (const lineup of changed.lineups) {
    const season = saved.schedule.find((row) => row.date === lineup.date && row.away === lineup.away && row.home === lineup.home)?.season ?? 2026;
    const fixture = maps.fixtureId.get(gameKey(season, lineup.date, lineup.away, lineup.home));
    if (!fixture) continue;
    for (const side of ["away", "home"] as const) {
      const team = maps.teamId.get(side === "away" ? lineup.away : lineup.home);
      const roster = side === "away" ? lineup.awayPlayers : lineup.homePlayers;
      if (!team || roster.length === 0) continue;
      const key = `${fixture}|${team}`;
      const have = current.get(key);
      const haveSlots = have ? (slotsByVersion.get(have.id) ?? []).sort((a, b) => a.slot - b.slot) : [];
      const same =
        have &&
        have.status === lineup.lineupStatus &&
        have.source === lineup.source &&
        haveSlots.length === roster.length &&
        haveSlots.every((slot, index) => {
          const player = roster[index];
          return player && maps.playerId.get(player.playerId) === slot.player_id && player.starter === slot.starter;
        });
      if (same) continue;
      if (have) {
        const { error } = await client.from("lineup_version").update({ is_current: false }).eq("id", have.id);
        if (error) throw new Error(error.message);
      }
      const version = (maxVersion.get(key) ?? 0) + 1;
      const { data, error } = await client
        .from("lineup_version")
        .insert({ fixture_id: fixture, team_id: team, version, status: lineup.lineupStatus, source: lineup.source, is_current: true })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "lineup_version insert failed");
      await insertChunks(
        client,
        "lineup_slot",
        roster.flatMap((player, index) => {
          const person = maps.playerId.get(player.playerId);
          if (!person) return [];
          return [{ lineup_version_id: data.id, slot: index + 1, position: player.position || "F", player_id: person, starter: player.starter }];
        }),
      );
    }
  }
}

interface OfferState {
  marketId: number;
  book: number;
  side: string;
  line: number;
  price: number | null;
}

interface OfferBook {
  offers: Map<string, OfferState>;
  /** By market, book and side, so a line that moves twice in one run is written once. */
  pendingOffers: Map<string, Record<string, unknown>>;
  pendingChanges: Record<string, unknown>[];
}

interface MarketRow {
  id: number;
  fixture_id: number;
  market_type: string;
  player_id: number | null;
  stat_code: string | null;
  line_feed: string;
}

/** The database ids of every game on these nights. */
function fixturesOn(maps: Maps, nights: ReadonlySet<string>): number[] {
  return [...maps.fixtureId].flatMap(([key, id]) => (nights.has(key.split("|")[1] ?? "") ? [id] : []));
}

/** The database ids of these games. */
function fixturesOf(maps: Maps, games: ReadonlySet<string>): number[] {
  return [...maps.fixtureId].flatMap(([key, id]) => {
    const [, date = "", away = "", home = ""] = key.split("|");
    return games.has(pricedGame(date, away, home)) ? [id] : [];
  });
}

/** The markets already stored for these games, by what each one prices. Every other game's stay unread. */
async function storedMarkets(client: SupabaseClient, fixtures: readonly number[]): Promise<{ ids: number[]; game: Map<string, number>; prop: Map<string, number> }> {
  const markets = await readRowsIn<MarketRow>(client, "market", "id,fixture_id,market_type,player_id,stat_code,line_feed", "fixture_id", fixtures);
  const game = new Map<string, number>();
  const prop = new Map<string, number>();
  for (const market of markets) {
    if (market.market_type === "player_prop" && market.player_id && market.stat_code) {
      prop.set(`${market.fixture_id}|${market.player_id}|${market.stat_code}|${market.line_feed}`, market.id);
    } else {
      game.set(`${market.fixture_id}|${market.market_type}|${market.line_feed}`, market.id);
    }
  }
  return { ids: markets.map((market) => market.id), game, prop };
}

/** The prices stored for these markets, by market, book and side. */
async function storedPrices(client: SupabaseClient, table: "offer_current" | "closing_line", markets: readonly number[]): Promise<Map<string, OfferState>> {
  type PriceRow = { market_id: number; sportsbook_id: number | null; side: string; line: string | number; price_american: number | null };
  const prices = new Map<string, OfferState>();
  for (const row of await readRowsIn<PriceRow>(client, table, "market_id,sportsbook_id,side,line,price_american", "market_id", markets)) {
    if (row.sportsbook_id === null) continue;
    prices.set(`${row.market_id}|${row.sportsbook_id}|${row.side}`, { marketId: row.market_id, book: row.sportsbook_id, side: row.side, line: Number(row.line), price: row.price_american });
  }
  return prices;
}

async function flushOffers(client: SupabaseClient, book: OfferBook): Promise<void> {
  await upsertChunks(client, "offer_current", [...book.pendingOffers.values()], "market_id,sportsbook_id,side,line");
  await insertChunks(client, "offer_change", book.pendingChanges);
  book.pendingOffers.clear();
  book.pendingChanges = [];
}

/** Write a price that differs from the stored one. `movedAt` is null when the change is not a price move to keep. */
async function writeOffer(client: SupabaseClient, book: OfferBook, marketId: number, sportsbook: number, { side, line, price }: PricedSide, movedAt: string | null): Promise<void> {
  const key = `${marketId}|${sportsbook}|${side}`;
  const have = book.offers.get(key);
  if (have && have.line === line && have.price === price) return;
  if (have && have.line !== line) {
    const { error } = await client.from("offer_current").delete().eq("market_id", marketId).eq("sportsbook_id", sportsbook).eq("side", side).eq("line", have.line);
    if (error) throw new Error(error.message);
  }
  book.pendingOffers.set(key, { market_id: marketId, sportsbook_id: sportsbook, side, line, price_american: price, is_primary: true, quoted_at: new Date().toISOString() });
  if (movedAt) book.pendingChanges.push({ market_id: marketId, sportsbook_id: sportsbook, side, line, price_american: price, changed_at: movedAt });
  book.offers.set(key, { marketId, book: sportsbook, side, line, price });
}

/** The time to record this game's price move at, or null when its price is not a move. */
function movedAt(maps: Maps, fixture: number, live: boolean): string | null {
  const start = maps.fixtureStart.get(fixture);
  return start ? moveTime(live, start, Date.now()) : null;
}

async function ensureGameMarket(client: SupabaseClient, ids: Map<string, number>, fixture: number, type: string, feed: string): Promise<number> {
  const key = `${fixture}|${type}|${feed}`;
  const have = ids.get(key);
  if (have) return have;
  const { data, error } = await client.from("market").insert({ fixture_id: fixture, market_type: type, line_feed: feed }).select("id").single();
  if (error || !data) throw new Error(error?.message ?? "market insert failed");
  ids.set(key, data.id as number);
  return data.id as number;
}

function lineFixture(line: SavedGameLine, saved: SavedNba, maps: Maps): number | undefined {
  const [, away = "", home = ""] = lineGame(line).split("|");
  const season = saved.schedule.find((row) => row.date === line.date && row.away === away && row.home === home)?.season ?? 2026;
  return maps.fixtureId.get(gameKey(season, line.date, away, home));
}

async function syncLines(client: SupabaseClient, lines: readonly SavedGameLine[], feed: "odds" | "bdl", saved: SavedNba, maps: Maps, book: OfferBook, ids: Map<string, number>): Promise<void> {
  for (const line of lines) {
    const fixture = lineFixture(line, saved, maps);
    const sportsbook = BOOK_ID[line.book];
    if (!fixture || !sportsbook) continue;
    const moved = movedAt(maps, fixture, line.live === true);
    for (const market of lineMarkets(line)) {
      const marketId = await ensureGameMarket(client, ids, fixture, market.type, feed);
      for (const side of market.sides) await writeOffer(client, book, marketId, sportsbook, side, moved);
    }
  }
  await flushOffers(client, book);
}

function propFixtures(saved: SavedNba, maps: Maps): (prop: SavedNba["props"][number]) => number | undefined {
  const seasonByVendor = new Map(saved.gameIds.map((game) => [game.vendorId, game.season]));
  return (prop) => maps.fixtureId.get(gameKey(seasonByVendor.get(prop.vendorGameId) ?? 2026, prop.date, prop.away, prop.home));
}

async function syncProps(client: SupabaseClient, props: SavedNba["props"], saved: SavedNba, maps: Maps, book: OfferBook, ids: Map<string, number>): Promise<void> {
  const fixtureOf = propFixtures(saved, maps);
  // A database seeded before a book was added has no row for it.
  if (props.some((prop) => prop.book)) await upsertChunks(client, "sportsbook", sportsbookRows(), "id");
  if (props.some((prop) => !isCoreStat(prop.stat))) await upsertChunks(client, "stat_definition", statRows(), "league_id,code");
  for (const prop of props) {
    const fixture = fixtureOf(prop);
    const player = maps.playerId.get(prop.playerId);
    const sportsbook = propBookRowId(prop);
    if (!fixture || !player || !sportsbook) continue;
    const key = `${fixture}|${player}|${prop.stat}|${propFeed(prop)}`;
    let marketId = ids.get(key);
    if (!marketId) {
      const { data, error } = await client
        .from("market")
        .insert({ fixture_id: fixture, market_type: "player_prop", player_id: player, stat_code: prop.stat, line_feed: propFeed(prop), is_featured: prop.stat === "PTS" })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "prop market insert failed");
      marketId = data.id as number;
      ids.set(key, marketId);
    }
    const moved = movedAt(maps, fixture, prop.live === true);
    for (const side of propSides(prop)) await writeOffer(client, book, marketId, sportsbook, side, moved);
  }
  await flushOffers(client, book);
}

/**
 * The last price before tip of every game here that is over, whether or not a
 * price changed in this run. Only a `live` price is one. A game without it has
 * no closing price, which is not the same as its opening one.
 */
async function syncClosing(client: SupabaseClient, saved: SavedNba, maps: Maps, games: ReadonlySet<string>): Promise<void> {
  const over = (fixture: number | undefined): fixture is number => fixture !== undefined && maps.fixtureStart.get(fixture)?.status === "final";
  const lines = saved.bdlLines.filter((line) => line.live && games.has(lineGame(line)) && over(lineFixture(line, saved, maps)));
  const fixtureOf = propFixtures(saved, maps);
  const props = saved.props.filter((prop) => prop.live && games.has(propGame(prop)) && over(fixtureOf(prop)));
  if (lines.length === 0 && props.length === 0) return;

  const { ids, game, prop: propIds } = await storedMarkets(client, fixturesOf(maps, new Set([...lines.map(lineGame), ...props.map(propGame)])));
  const have = await storedPrices(client, "closing_line", ids);
  const rows: Record<string, unknown>[] = [];
  const close = (marketId: number | undefined, sportsbook: number | undefined, sides: readonly PricedSide[]) => {
    if (!marketId || !sportsbook) return;
    for (const { side, line, price } of sides) {
      const stored = have.get(`${marketId}|${sportsbook}|${side}`);
      if (stored && stored.line === line && stored.price === price) continue;
      rows.push({ market_id: marketId, sportsbook_id: sportsbook, side, line, price_american: price });
    }
  };
  for (const line of lines) {
    for (const market of lineMarkets(line)) close(game.get(`${lineFixture(line, saved, maps)}|${market.type}|bdl`), BOOK_ID[line.book], market.sides);
  }
  for (const prop of props) close(propIds.get(`${fixtureOf(prop)}|${maps.playerId.get(prop.playerId)}|${prop.stat}|${propFeed(prop)}`), propBookRowId(prop), propSides(prop));
  await upsertChunks(client, "closing_line", rows, "market_id,sportsbook_id,side");
}

async function syncInjuries(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<boolean> {
  const current = await readAllRows<{ player_id: number; status: string; availability_event_id: number | null }>(
    client,
    "player_availability_current",
    "player_id,status,availability_event_id",
  );
  const events = await readRowsIn<{ id: number; note: string | null }>(
    client,
    "availability_event",
    "id,note",
    "id",
    current.flatMap((row) => row.availability_event_id ?? []),
  );
  const noteById = new Map(events.map((event) => [event.id, event.note ?? ""]));
  const have = new Map(current.map((row) => [row.player_id, row]));
  const seen = new Set<number>();
  let changed = false;
  const reportedAt = saved.injuries.savedAt ?? new Date().toISOString();
  for (const entry of saved.injuries.entries) {
    const player = maps.playerId.get(entry.playerId);
    const team = maps.teamId.get(entry.team);
    if (!player || !team) continue;
    seen.add(player);
    const row = have.get(player);
    const note = row?.availability_event_id ? noteById.get(row.availability_event_id) ?? "" : "";
    if (row && row.status === entry.status && note === entry.description) continue;
    const { data, error } = await client
      .from("availability_event")
      .insert({ league_id: 1, player_id: player, team_id: team, status: entry.status, note: entry.description, provider_id: 1, reported_at: reportedAt })
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "availability_event insert failed");
    const upsert = await client.from("player_availability_current").upsert({
      player_id: player,
      status: entry.status,
      availability_event_id: data.id,
      updated_at: reportedAt,
    });
    if (upsert.error) throw new Error(upsert.error.message);
    changed = true;
  }
  for (const row of current) {
    if (seen.has(row.player_id)) continue;
    const { error } = await client.from("player_availability_current").delete().eq("player_id", row.player_id);
    if (error) throw new Error(error.message);
    changed = true;
  }
  return changed;
}

async function syncStandings(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "team_standing",
    saved.standings.flatMap((row) => {
      const team = maps.teamId.get(row.abbr);
      if (!team) return [];
      return [{
        team_id: team, season_id: row.season, conference: row.conference, conference_rank: row.conferenceRank, wins: row.wins, losses: row.losses,
        home_wins: row.home?.wins ?? null, home_losses: row.home?.losses ?? null, away_wins: row.road?.wins ?? null, away_losses: row.road?.losses ?? null,
      }];
    }),
    "team_id,season_id",
  );
}

async function syncAverages(client: SupabaseClient, saved: SavedNba, maps: Maps): Promise<void> {
  await upsertChunks(
    client,
    "team_season_average",
    saved.averages.flatMap((row) => {
      const team = maps.teamId.get(row.team);
      if (!team) return [];
      return [{ season_id: row.season, team_id: team, category: row.category, type: row.type, stats: row.stats }];
    }),
    "season_id,team_id,category,type",
  );
}

async function syncAdvancedAndZones(client: SupabaseClient, changed: SavedNba, saved: SavedNba, maps: Maps): Promise<void> {
  const gameOnNight = new Map<string, { away: string; home: string; season: number }>();
  for (const row of saved.schedule) {
    gameOnNight.set(`${row.date}|${row.away}`, { away: row.away, home: row.home, season: row.season ?? 2026 });
    gameOnNight.set(`${row.date}|${row.home}`, { away: row.away, home: row.home, season: row.season ?? 2026 });
  }
  await upsertChunks(
    client,
    "player_advanced",
    changed.advanced.flatMap((row) => {
      const game = gameOnNight.get(`${row.date}|${row.team}`);
      if (!game) return [];
      const fixture = maps.fixtureId.get(gameKey(row.season, row.date, game.away, game.home));
      const player = maps.playerId.get(row.playerId);
      const team = maps.teamId.get(row.team);
      if (!fixture || !player || !team) return [];
      return [{ fixture_id: fixture, player_id: player, team_id: team, game_date: row.date, pace: row.pace, usage: row.usage }];
    }),
    "fixture_id,player_id",
  );
  await upsertChunks(
    client,
    "player_shot_zone",
    changed.zones.flatMap((row) => {
      const game = gameOnNight.get(`${row.date}|${row.team}`);
      if (!game || game.season !== row.season) return [];
      const fixture = maps.fixtureId.get(gameKey(row.season, row.date, game.away, game.home));
      const player = maps.playerId.get(row.playerId);
      const team = maps.teamId.get(row.team);
      if (!fixture || !player || !team) return [];
      return [{ fixture_id: fixture, player_id: player, team_id: team, game_date: row.date, zone: row.zone, fgm: row.fgm, fga: row.fga }];
    }),
    "fixture_id,player_id,zone",
  );
}

/**
 * Seed an empty database, or write the rows that changed since the last run.
 * Only the ids, games, prices and lineups those rows name are read back, so a
 * run costs what changed and not the size of the tables.
 */
export async function syncSavedNba(client: SupabaseClient, saved: SavedNba, changed: SavedNba): Promise<{ seeded: boolean }> {
  const fixtures = await client.from("fixture").select("id").eq("league_id", 1).limit(1);
  if (fixtures.error) throw new Error(fixtures.error.message);
  if (fixtures.data.length === 0) {
    await seedNbaDatabase(client, saved);
    return { seeded: true };
  }

  const needs = withClosingLookups(tableNeeds(changed), saved);
  const maps = await loadIds(client, needs);
  await ensurePlayers(client, changed, maps);
  await syncFixtures(client, changed, maps);
  await loadFixtures(client, needs, maps);
  await syncTeamGames(client, changed, maps);
  await syncGameIds(client, changed, maps);
  await syncLogs(client, changed, maps);
  await syncLineups(client, changed, saved, maps);
  if (needs.pricedGames.size > 0) {
    const { ids, game, prop } = await storedMarkets(client, fixturesOf(maps, needs.pricedGames));
    const book: OfferBook = { offers: await storedPrices(client, "offer_current", ids), pendingOffers: new Map(), pendingChanges: [] };
    await syncLines(client, changed.bdlLines, "bdl", saved, maps, book, game);
    await syncLines(client, changed.lines, "odds", saved, maps, book, game);
    await syncProps(client, changed.props, saved, maps, book, prop);
  }
  await syncClosing(client, saved, maps, needs.closingGames);
  if (changed.injuries.entries.length > 0) await syncInjuries(client, changed, maps);
  await syncStandings(client, changed, maps);
  await syncAverages(client, changed, maps);
  await syncAdvancedAndZones(client, changed, saved, maps);
  return { seeded: false };
}
