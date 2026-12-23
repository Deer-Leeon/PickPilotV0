import type { SupabaseClient } from "@supabase/supabase-js";
import type { SavedGameLine } from "./fixtures/nba/realLines";
import { seedNbaDatabase } from "./publishNba";
import type { SavedNba } from "./savedNba";
import { readAllRows, readRowsIn } from "./supabaseClient";

const BOOK_ID: Record<string, number> = { FD: 1, DK: 2, MGM: 3, CZR: 4, PIN: 5 };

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

interface Maps {
  teamId: Map<string, number>;
  playerId: Map<number, number>;
  fixtureId: Map<string, number>;
  fixtureStatus: Map<number, string>;
  /** Vendor game ids that already name a fixture. */
  mappedGames: Set<string>;
}

async function loadMaps(client: SupabaseClient): Promise<Maps> {
  const [teams, maps, fixtures] = await Promise.all([
    readAllRows<{ id: number; abbr: string }>(client, "team", "id,abbr"),
    readAllRows<{ entity_type: string; provider_key: string; entity_id: number }>(client, "provider_entity_map", "entity_type,provider_key,entity_id"),
    readAllRows<{ id: number; season_id: number; slate_date: string; away_team_id: number; home_team_id: number; status: string }>(
      client,
      "fixture",
      "id,season_id,slate_date,away_team_id,home_team_id,status",
    ),
  ]);
  const teamId = new Map(teams.map((team) => [team.abbr, team.id]));
  const abbrById = new Map(teams.map((team) => [team.id, team.abbr]));
  const playerId = new Map<number, number>();
  const mappedGames = new Set<string>();
  for (const row of maps) {
    if (row.entity_type === "fixture") mappedGames.add(row.provider_key);
    if (row.entity_type === "player") playerId.set(Number(row.provider_key), row.entity_id);
  }
  const fixtureId = new Map<string, number>();
  const fixtureStatus = new Map<number, string>();
  for (const fixture of fixtures) {
    const away = abbrById.get(fixture.away_team_id);
    const home = abbrById.get(fixture.home_team_id);
    if (!away || !home) continue;
    fixtureId.set(gameKey(fixture.season_id, fixture.slate_date, away, home), fixture.id);
    fixtureStatus.set(fixture.id, fixture.status);
  }
  return { teamId, playerId, fixtureId, fixtureStatus, mappedGames };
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

  const missing = [...people.entries()].filter(([vendorId]) => !maps.playerId.has(vendorId));
  if (missing.length === 0) return;

  const existing = await readAllRows<{ slug: string }>(client, "player", "slug");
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
  if (saved.schedule.length === 0) return;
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
  const refreshed = await loadMaps(client);
  maps.fixtureId = refreshed.fixtureId;
  maps.fixtureStatus = refreshed.fixtureStatus;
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
        min: row.min, pts: row.pts, reb: row.reb, ast: row.ast, fgm: row.fgm, fga: row.fga, fg3m: row.fg3m, fg3a: row.fg3a, ftm: row.ftm, fta: row.fta, tov: row.tov, pf: row.pf,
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
  price: number;
}

interface ClosingState {
  line: number;
  price: number;
}

interface OfferBook {
  offers: Map<string, OfferState>;
  closing: Map<string, ClosingState>;
  /** Both by market, book and side, so a line that moves twice in one run is written once. */
  pendingClosing: Map<string, Record<string, unknown>>;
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

/** The markets and prices already stored for these games. Every other game's stay unread. */
async function storedOffers(client: SupabaseClient, fixtures: readonly number[]): Promise<{ book: OfferBook; game: Map<string, number>; prop: Map<string, number> }> {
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
  const ids = markets.map((market) => market.id);
  const book: OfferBook = { offers: new Map(), closing: new Map(), pendingClosing: new Map(), pendingOffers: new Map(), pendingChanges: [] };
  const columns = "market_id,sportsbook_id,side,line,price_american";
  type PriceRow = { market_id: number; sportsbook_id: number | null; side: string; line: string | number; price_american: number };
  for (const row of await readRowsIn<PriceRow>(client, "offer_current", columns, "market_id", ids)) {
    if (row.sportsbook_id === null) continue;
    const key = `${row.market_id}|${row.sportsbook_id}|${row.side}`;
    book.offers.set(key, { marketId: row.market_id, book: row.sportsbook_id, side: row.side, line: Number(row.line), price: row.price_american });
  }
  for (const row of await readRowsIn<PriceRow>(client, "closing_line", columns, "market_id", ids)) {
    if (row.sportsbook_id === null) continue;
    book.closing.set(`${row.market_id}|${row.sportsbook_id}|${row.side}`, { line: Number(row.line), price: row.price_american });
  }
  return { book, game, prop };
}

async function flushOffers(client: SupabaseClient, book: OfferBook): Promise<void> {
  await upsertChunks(client, "offer_current", [...book.pendingOffers.values()], "market_id,sportsbook_id,side,line");
  await insertChunks(client, "offer_change", book.pendingChanges);
  book.pendingOffers.clear();
  book.pendingChanges = [];
  await upsertChunks(client, "closing_line", [...book.pendingClosing.values()], "market_id,sportsbook_id,side");
  book.pendingClosing.clear();
}

function rememberClosing(book: OfferBook, marketId: number, sportsbook: number, side: string, line: number, price: number): void {
  const key = `${marketId}|${sportsbook}|${side}`;
  const have = book.closing.get(key);
  if (have && have.line === line && have.price === price) return;
  book.pendingClosing.set(key, { market_id: marketId, sportsbook_id: sportsbook, side, line, price_american: price });
  book.closing.set(key, { line, price });
}

async function writeOffer(
  client: SupabaseClient,
  book: OfferBook,
  marketId: number,
  sportsbook: number,
  side: string,
  line: number,
  price: number,
  closing: boolean,
): Promise<boolean> {
  const key = `${marketId}|${sportsbook}|${side}`;
  const have = book.offers.get(key);
  if (have && have.line === line && have.price === price) {
    if (closing) rememberClosing(book, marketId, sportsbook, side, line, price);
    return false;
  }
  if (have && have.line !== line) {
    const { error } = await client.from("offer_current").delete().eq("market_id", marketId).eq("sportsbook_id", sportsbook).eq("side", side).eq("line", have.line);
    if (error) throw new Error(error.message);
  }
  book.pendingOffers.set(key, { market_id: marketId, sportsbook_id: sportsbook, side, line, price_american: price, is_primary: true, quoted_at: new Date().toISOString() });
  book.pendingChanges.push({ market_id: marketId, sportsbook_id: sportsbook, side, line, price_american: price });
  if (closing) rememberClosing(book, marketId, sportsbook, side, line, price);
  book.offers.set(key, { marketId, book: sportsbook, side, line, price });
  return true;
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

async function syncLines(client: SupabaseClient, lines: readonly SavedGameLine[], feed: "odds" | "bdl", saved: SavedNba, maps: Maps, book: OfferBook, ids: Map<string, number>): Promise<boolean> {
  let changed = false;
  for (const line of lines) {
    const [awaySlug, homeSlug] = line.id.split("-");
    const away = (awaySlug ?? "").toUpperCase();
    const home = (homeSlug ?? "").toUpperCase();
    const season = saved.schedule.find((row) => row.date === line.date && row.away === away && row.home === home)?.season ?? 2026;
    const fixture = maps.fixtureId.get(gameKey(season, line.date, away, home));
    const sportsbook = BOOK_ID[line.book];
    if (!fixture || !sportsbook) continue;
    const closing = maps.fixtureStatus.get(fixture) === "final";
    const markets = [
      { type: "spread", sides: [{ side: "away", line: line.spread.away.line ?? 0, price: line.spread.away.price }, { side: "home", line: line.spread.home.line ?? 0, price: line.spread.home.price }] },
      { type: "moneyline", sides: [{ side: "away", line: 0, price: line.moneyline.away.price }, { side: "home", line: 0, price: line.moneyline.home.price }] },
      { type: "total", sides: [{ side: "over", line: line.total.over.line ?? 0, price: line.total.over.price }, { side: "under", line: line.total.under.line ?? 0, price: line.total.under.price }] },
    ];
    for (const market of markets) {
      const marketId = await ensureGameMarket(client, ids, fixture, market.type, feed);
      for (const side of market.sides) {
        if (await writeOffer(client, book, marketId, sportsbook, side.side, side.line, side.price, closing)) changed = true;
      }
    }
  }
  await flushOffers(client, book);
  return changed;
}

async function syncProps(client: SupabaseClient, props: SavedNba["props"], saved: SavedNba, maps: Maps, book: OfferBook, ids: Map<string, number>): Promise<boolean> {
  let changed = false;
  const seasonByVendor = new Map(saved.gameIds.map((game) => [game.vendorId, game.season]));
  for (const prop of props) {
    const season = seasonByVendor.get(prop.vendorGameId) ?? 2026;
    const fixture = maps.fixtureId.get(gameKey(season, prop.date, prop.away, prop.home));
    const player = maps.playerId.get(prop.playerId);
    if (!fixture || !player) continue;
    const key = `${fixture}|${player}|${prop.stat}|bdl`;
    let marketId = ids.get(key);
    if (!marketId) {
      const { data, error } = await client
        .from("market")
        .insert({ fixture_id: fixture, market_type: "player_prop", player_id: player, stat_code: prop.stat, line_feed: "bdl", is_featured: prop.stat === "PTS" })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "prop market insert failed");
      marketId = data.id as number;
      ids.set(key, marketId);
    }
    const closing = maps.fixtureStatus.get(fixture) === "final";
    if (await writeOffer(client, book, marketId, 1, "over", prop.line, prop.over, closing)) changed = true;
    if (await writeOffer(client, book, marketId, 1, "under", prop.line, prop.under, closing)) changed = true;
  }
  await flushOffers(client, book);
  return changed;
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
 * Only the changed nights' prices and lineups are read back, so a run costs
 * what changed and not the size of the tables.
 */
export async function syncSavedNba(client: SupabaseClient, saved: SavedNba, changed: SavedNba): Promise<{ seeded: boolean }> {
  const fixtures = await client.from("fixture").select("id").limit(1);
  if (fixtures.error) throw new Error(fixtures.error.message);
  if (fixtures.data.length === 0) {
    await seedNbaDatabase(client, saved);
    return { seeded: true };
  }

  const maps = await loadMaps(client);
  await ensurePlayers(client, changed, maps);
  await syncFixtures(client, changed, maps);
  await syncGameIds(client, changed, maps);
  await syncLogs(client, changed, maps);
  await syncLineups(client, changed, saved, maps);
  const priced = new Set([...changed.bdlLines, ...changed.lines, ...changed.props].map((row) => row.date));
  if (priced.size > 0) {
    const { book, game, prop } = await storedOffers(client, fixturesOn(maps, priced));
    await syncLines(client, changed.bdlLines, "bdl", saved, maps, book, game);
    await syncLines(client, changed.lines, "odds", saved, maps, book, game);
    await syncProps(client, changed.props, saved, maps, book, prop);
  }
  if (changed.injuries.entries.length > 0) await syncInjuries(client, changed, maps);
  await syncStandings(client, changed, maps);
  await syncAverages(client, changed, maps);
  await syncAdvancedAndZones(client, changed, saved, maps);
  return { seeded: false };
}
