import type { SupabaseClient } from "@supabase/supabase-js";
import { NBA, SPORTSBOOKS } from "./fixtures/nba/league";
import { NBA_TEAMS } from "./fixtures/nba/teams";
import type { SavedGameLine } from "./fixtures/nba/realLines";
import type { SavedNba } from "./savedNba";
import { bumpDataRevision, readAllRows } from "./supabaseClient";
import { withNbaDatabase } from "./applyNbaSchema";

const BOOK_ID: Record<string, number> = { FD: 1, DK: 2, MGM: 3, CZR: 4, PIN: 5 };
const STATS = [
  ["PTS", "Points", "PTS", "counting", ["pts"]],
  ["AST", "Assists", "AST", "counting", ["ast"]],
  ["REB", "Rebounds", "REB", "counting", ["reb"]],
  ["3PM", "Threes", "3PM", "counting", ["fg3m"]],
  ["PA", "Pts+Ast", "P+A", "combo", ["pts", "ast"]],
  ["PR", "Pts+Reb", "P+R", "combo", ["pts", "reb"]],
  ["RA", "Reb+Ast", "R+A", "combo", ["reb", "ast"]],
  ["PRA", "Pts+Reb+Ast", "P+R+A", "combo", ["pts", "reb", "ast"]],
  ["DD", "Double-double", "DD", "yes_no", []],
] as const;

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

function gameKey(season: number, date: string, away: string, home: string): string {
  return `${season}|${date}|${away}|${home}`;
}

async function must<T>(result: { data: T; error: { message: string } | null }): Promise<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

async function insertChunks(client: SupabaseClient, table: string, rows: Record<string, unknown>[]): Promise<void> {
  for (let index = 0; index < rows.length; index += 500) {
    const chunk = rows.slice(index, index + 500);
    if (chunk.length === 0) continue;
    const { error } = await client.from(table).insert(chunk);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

async function insertReturning<T>(client: SupabaseClient, table: string, rows: Record<string, unknown>[], columns: string): Promise<T[]> {
  const out: T[] = [];
  for (let index = 0; index < rows.length; index += 500) {
    const chunk = rows.slice(index, index + 500);
    if (chunk.length === 0) continue;
    const { data, error } = await client.from(table).insert(chunk).select(columns);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...((data ?? []) as T[]));
  }
  return out;
}

export async function truncateNbaTables(): Promise<void> {
  await withNbaDatabase(async (sql) => {
    await sql.unsafe(`
      truncate
        player_shot_zone_split, player_shot_zone, closing_line, offer_change, offer_current, market,
        player_advanced, team_season_average, team_rank_snapshot, player_availability_current, availability_event,
        lineup_slot, lineup_version, participation, player_game, team_game, team_standing, fixture,
        roster_membership, provider_entity_map, player, team, venue
      restart identity cascade
    `);
  });
}

/** Replace the NBA tables with the current saved files, then bump the revision. */
export async function seedNbaDatabase(client: SupabaseClient, saved: SavedNba): Promise<{ revision: number; counts: Record<string, number> }> {
  await truncateNbaTables();

  await must(await client.from("league").upsert({
    id: 1, slug: "nba", name: NBA.name, sport: "basketball", team_count: 30, timezone: "America/New_York", is_active: true, sort_order: 1,
  }));
  await must(await client.from("season").upsert([
    { id: 2025, league_id: 1, label: "2025-26", short_label: "'25-'26", is_current: false },
    { id: 2026, league_id: 1, label: "2026-27", short_label: "'26-'27", is_current: true },
  ]));
  await must(await client.from("provider").upsert([
    { id: 1, code: "balldontlie", name: "BallDontLie" },
    { id: 2, code: "the_odds_api", name: "The Odds API" },
  ]));
  await must(await client.from("sportsbook").upsert(SPORTSBOOKS.map((book, index) => ({
    id: BOOK_ID[book.id],
    code: book.id,
    name: book.name,
    brand_color: book.color,
    brand_on_color: book.onColor,
    is_default: true,
    is_active: true,
    sort_order: index + 1,
  }))));
  await must(await client.from("stat_definition").upsert(STATS.map((stat, index) => ({
    league_id: 1, code: stat[0], label: stat[1], short_label: stat[2], kind: stat[3], components: [...stat[4]], sort_order: index + 1, is_active: true,
  }))));
  await must(await client.from("rank_metric").upsert({
    code: "def_vs_pos_pts", league_id: 1, label: "Def vs Position", side: "defense", dimension: "position", by_position: true, source: "box_score", unit: "per_game",
  }));

  await insertChunks(client, "venue", NBA_TEAMS.flatMap((team) => team.venue ? [{ name: team.venue.name, city: team.venue.city }] : []));
  const venues = await readAllRows<{ id: number; name: string }>(client, "venue", "id,name");
  const venueId = new Map((venues ?? []).map((venue) => [venue.name as string, venue.id as number]));

  await insertChunks(client, "team", NBA_TEAMS.map((team) => ({
    league_id: 1,
    slug: team.id,
    abbr: team.abbr,
    city: team.city,
    nickname: team.nickname,
    full_name: team.fullName,
    primary_color: team.color,
    logo_key: team.logoKey,
    venue_id: team.venue ? venueId.get(team.venue.name) ?? null : null,
    conference: saved.standings.find((row) => row.abbr === team.abbr)?.conference ?? null,
    is_active: true,
  })));
  const teams = await readAllRows<{ id: number; abbr: string }>(client, "team", "id,abbr");
  const teamId = new Map((teams ?? []).map((team) => [team.abbr as string, team.id as number]));
  const abbrById = new Map((teams ?? []).map((team) => [team.id as number, team.abbr as string]));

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

  const slugCount = new Map<string, number[]>();
  for (const [id, person] of people) {
    const slug = slugify(person.name);
    const group = slugCount.get(slug) ?? [];
    group.push(id);
    slugCount.set(slug, group);
  }
  const slugOf = new Map<number, string>();
  for (const [slug, ids] of slugCount) {
    const sorted = [...ids].sort((a, b) => a - b);
    for (const id of sorted) slugOf.set(id, sorted.length === 1 ? slug : `${slug}-${id}`);
  }

  const headshots = new Map<number, string>();
  const pairs = JSON.parse(await (await import("node:fs/promises")).readFile(new URL("./fixtures/nba/real-headshots.json", import.meta.url), "utf8")) as { vendorId: string; nbaId: string }[];
  for (const pair of pairs) headshots.set(Number(pair.vendorId), pair.nbaId);

  await insertChunks(client, "player", [...people.entries()].map(([vendorId, person]) => {
    const names = namesOf(person.name);
    return {
      league_id: 1,
      slug: slugOf.get(vendorId),
      first_name: names.first,
      last_name: names.last,
      full_name: person.name,
      suffix: names.suffix,
      position: person.position || "F",
      matchup_position: matchupPosition(person.position),
      position_group: positionGroup(person.position),
      headshot_key: headshots.get(vendorId) ?? null,
      current_team_id: teamId.get(person.team) ?? null,
      is_active: true,
    };
  }));
  const players = await readAllRows<{ id: number; slug: string }>(client, "player", "id,slug");
  const playerIdBySlug = new Map((players ?? []).map((player) => [player.slug as string, player.id as number]));
  const playerId = new Map<number, number>();
  for (const [vendorId, slug] of slugOf) {
    const id = playerIdBySlug.get(slug);
    if (id !== undefined) playerId.set(vendorId, id);
  }
  await insertChunks(client, "provider_entity_map", [...playerId.entries()].map(([vendorId, id]) => ({
    provider_id: 1, entity_type: "player", provider_key: String(vendorId), entity_id: id, confidence: "exact",
  })));

  const scheduleByKey = new Map(saved.schedule.map((row) => [gameKey(row.season ?? 2026, row.date, row.away, row.home), row]));
  const gameOnNight = new Map<string, { away: string; home: string; season: number }>();
  for (const row of saved.schedule) {
    gameOnNight.set(`${row.date}|${row.away}`, { away: row.away, home: row.home, season: row.season ?? 2026 });
    gameOnNight.set(`${row.date}|${row.home}`, { away: row.away, home: row.home, season: row.season ?? 2026 });
  }

  await insertChunks(client, "fixture", saved.schedule.flatMap((row) => {
    const away = teamId.get(row.away);
    const home = teamId.get(row.home);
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
    }];
  }));
  const fixtures = await readAllRows<{
    id: number;
    season_id: number;
    slate_date: string;
    away_team_id: number;
    home_team_id: number;
    status: string;
  }>(client, "fixture", "id,season_id,slate_date,away_team_id,home_team_id,status");
  const fixtureId = new Map<string, number>();
  const fixtureStatus = new Map<number, string>();
  for (const fixture of fixtures ?? []) {
    const away = abbrById.get(fixture.away_team_id as number);
    const home = abbrById.get(fixture.home_team_id as number);
    if (!away || !home) continue;
    fixtureId.set(gameKey(fixture.season_id as number, fixture.slate_date as string, away, home), fixture.id as number);
    fixtureStatus.set(fixture.id as number, fixture.status as string);
  }
  const idByGame = new Map(saved.gameIds.map((game) => [gameKey(game.season, game.date, game.away, game.home), game.vendorId]));
  await insertChunks(client, "provider_entity_map", [...fixtureId.entries()].flatMap(([key, id]) => {
    const vendorId = idByGame.get(key);
    if (vendorId === undefined) return [];
    return [{ provider_id: 1, entity_type: "fixture", provider_key: String(vendorId), entity_id: id, confidence: "exact" }];
  }));

  await insertChunks(client, "player_game", saved.logs.flatMap((row) => {
    const fixture = fixtureId.get(gameKey(row.season, row.date, row.away, row.home));
    const player = playerId.get(row.playerId);
    const team = teamId.get(row.team);
    const opponent = teamId.get(row.team === row.away ? row.home : row.away);
    if (!fixture || !player || !team || !opponent) return [];
    return [{
      fixture_id: fixture, player_id: player, team_id: team, opponent_team_id: opponent, game_date: row.date, is_home: row.team === row.home,
      min: row.min, pts: row.pts, reb: row.reb, ast: row.ast, fgm: row.fgm, fga: row.fga, fg3m: row.fg3m, fg3a: row.fg3a, ftm: row.ftm, fta: row.fta, tov: row.tov, pf: row.pf,
    }];
  }));
  await insertChunks(client, "participation", saved.logs.flatMap((row) => {
    const fixture = fixtureId.get(gameKey(row.season, row.date, row.away, row.home));
    const player = playerId.get(row.playerId);
    const team = teamId.get(row.team);
    if (!fixture || !player || !team) return [];
    return [{ fixture_id: fixture, player_id: player, team_id: team, status: row.min !== null && row.min > 0 ? "played" : "dnp_coach" }];
  }));
  await insertChunks(client, "roster_membership", [...people.entries()].flatMap(([vendorId, person]) => {
    const player = playerId.get(vendorId);
    const team = teamId.get(person.team);
    if (!player || !team) return [];
    return [{ player_id: player, team_id: team, season_id: 2026, starts_on: "2025-10-01", depth_role: "bench", depth_order: 0 }];
  }));
  await insertChunks(client, "team_game", saved.schedule.flatMap((row) => {
    if (row.status !== "final" && row.status !== "live") return [];
    const fixture = fixtureId.get(gameKey(row.season ?? 2026, row.date, row.away, row.home));
    const away = teamId.get(row.away);
    const home = teamId.get(row.home);
    if (!fixture || !away || !home) return [];
    return [
      { fixture_id: fixture, team_id: away, opponent_team_id: home, game_date: row.date, is_home: false, pts: row.awayScore, pts_allowed: row.homeScore, won: row.awayScore !== null && row.homeScore !== null ? row.awayScore > row.homeScore : null },
      { fixture_id: fixture, team_id: home, opponent_team_id: away, game_date: row.date, is_home: true, pts: row.homeScore, pts_allowed: row.awayScore, won: row.awayScore !== null && row.homeScore !== null ? row.homeScore > row.awayScore : null },
    ];
  }));

  const versionRows: Record<string, unknown>[] = [];
  const versionMeta: { fixture: number; team: number; roster: SavedNba["lineups"][number]["awayPlayers"] }[] = [];
  for (const lineup of saved.lineups) {
    const season = scheduleByKey.get(gameKey(2026, lineup.date, lineup.away, lineup.home))?.season
      ?? scheduleByKey.get(gameKey(2025, lineup.date, lineup.away, lineup.home))?.season
      ?? 2026;
    const fixture = fixtureId.get(gameKey(season, lineup.date, lineup.away, lineup.home));
    if (!fixture) continue;
    for (const side of ["away", "home"] as const) {
      const team = teamId.get(side === "away" ? lineup.away : lineup.home);
      const roster = side === "away" ? lineup.awayPlayers : lineup.homePlayers;
      if (!team || roster.length === 0) continue;
      versionRows.push({ fixture_id: fixture, team_id: team, version: 1, status: lineup.lineupStatus, source: lineup.source, is_current: true });
      versionMeta.push({ fixture, team, roster });
    }
  }
  const versions = await insertReturning<{ id: number; fixture_id: number; team_id: number }>(client, "lineup_version", versionRows, "id,fixture_id,team_id");
  const versionId = new Map(versions.map((row) => [`${row.fixture_id}|${row.team_id}`, row.id]));
  await insertChunks(client, "lineup_slot", versionMeta.flatMap((meta) => {
    const id = versionId.get(`${meta.fixture}|${meta.team}`);
    if (!id) return [];
    return meta.roster.flatMap((player, index) => {
      const person = playerId.get(player.playerId);
      if (!person) return [];
      return [{ lineup_version_id: id, slot: index + 1, position: player.position || "F", player_id: person, starter: player.starter }];
    });
  }));

  async function writeLines(lines: readonly SavedGameLine[], feed: "odds" | "bdl") {
    const marketRows: Record<string, unknown>[] = [];
    const quotes: { key: string; book: number; sides: { side: string; line: number; price: number }[]; closing: boolean }[] = [];
    for (const line of lines) {
      const [awaySlug, homeSlug] = line.id.split("-");
      const away = (awaySlug ?? "").toUpperCase();
      const home = (homeSlug ?? "").toUpperCase();
      const season = scheduleByKey.get(gameKey(2026, line.date, away, home)) ? 2026 : 2025;
      const fixture = fixtureId.get(gameKey(season, line.date, away, home));
      const book = BOOK_ID[line.book];
      if (!fixture || !book) continue;
      const closing = fixtureStatus.get(fixture) === "final";
      for (const market of [
        { type: "spread", sides: [{ side: "away", line: line.spread.away.line ?? 0, price: line.spread.away.price }, { side: "home", line: line.spread.home.line ?? 0, price: line.spread.home.price }] },
        { type: "moneyline", sides: [{ side: "away", line: 0, price: line.moneyline.away.price }, { side: "home", line: 0, price: line.moneyline.home.price }] },
        { type: "total", sides: [{ side: "over", line: line.total.over.line ?? 0, price: line.total.over.price }, { side: "under", line: line.total.under.line ?? 0, price: line.total.under.price }] },
      ]) {
        marketRows.push({ fixture_id: fixture, market_type: market.type, line_feed: feed });
        quotes.push({ key: `${fixture}|${market.type}|${feed}`, book, sides: market.sides, closing });
      }
    }
    const created = await insertReturning<{ id: number; fixture_id: number; market_type: string; line_feed: string }>(client, "market", marketRows, "id,fixture_id,market_type,line_feed");
    const marketId = new Map(created.map((row) => [`${row.fixture_id}|${row.market_type}|${row.line_feed}`, row.id]));
    const offers: Record<string, unknown>[] = [];
    const changes: Record<string, unknown>[] = [];
    const closing: Record<string, unknown>[] = [];
    for (const quote of quotes) {
      const id = marketId.get(quote.key);
      if (!id) continue;
      for (const side of quote.sides) {
        offers.push({ market_id: id, sportsbook_id: quote.book, side: side.side, line: side.line, price_american: side.price, is_primary: true });
        changes.push({ market_id: id, sportsbook_id: quote.book, side: side.side, line: side.line, price_american: side.price });
        if (quote.closing) closing.push({ market_id: id, sportsbook_id: quote.book, side: side.side, line: side.line, price_american: side.price });
      }
    }
    await insertChunks(client, "offer_current", offers);
    await insertChunks(client, "offer_change", changes);
    await insertChunks(client, "closing_line", closing);
  }
  await writeLines(saved.bdlLines, "bdl");
  await writeLines(saved.lines, "odds");

  const seasonByVendor = new Map(saved.gameIds.map((game) => [game.vendorId, game.season]));
  const propMarkets = saved.props.flatMap((prop) => {
    const season = seasonByVendor.get(prop.vendorGameId) ?? 2026;
    const fixture = fixtureId.get(gameKey(season, prop.date, prop.away, prop.home));
    const player = playerId.get(prop.playerId);
    if (!fixture || !player) return [];
    return [{ fixture_id: fixture, market_type: "player_prop", player_id: player, stat_code: prop.stat, line_feed: "bdl", is_featured: prop.stat === "PTS" }];
  });
  const createdProps = await insertReturning<{ id: number; fixture_id: number; player_id: number; stat_code: string }>(client, "market", propMarkets, "id,fixture_id,player_id,stat_code");
  const propMarketId = new Map(createdProps.map((row) => [`${row.fixture_id}|${row.player_id}|${row.stat_code}`, row.id]));
  await insertChunks(client, "offer_current", saved.props.flatMap((prop) => {
    const season = seasonByVendor.get(prop.vendorGameId) ?? 2026;
    const fixture = fixtureId.get(gameKey(season, prop.date, prop.away, prop.home));
    const player = playerId.get(prop.playerId);
    if (!fixture || !player) return [];
    const id = propMarketId.get(`${fixture}|${player}|${prop.stat}`);
    if (!id) return [];
    return [
      { market_id: id, sportsbook_id: 1, side: "over", line: prop.line, price_american: prop.over, is_primary: true },
      { market_id: id, sportsbook_id: 1, side: "under", line: prop.line, price_american: prop.under, is_primary: true },
    ];
  }));
  await insertChunks(client, "offer_change", saved.props.flatMap((prop) => {
    const season = seasonByVendor.get(prop.vendorGameId) ?? 2026;
    const fixture = fixtureId.get(gameKey(season, prop.date, prop.away, prop.home));
    const player = playerId.get(prop.playerId);
    if (!fixture || !player) return [];
    const id = propMarketId.get(`${fixture}|${player}|${prop.stat}`);
    if (!id) return [];
    return [
      { market_id: id, sportsbook_id: 1, side: "over", line: prop.line, price_american: prop.over },
      { market_id: id, sportsbook_id: 1, side: "under", line: prop.line, price_american: prop.under },
    ];
  }));
  await insertChunks(client, "closing_line", saved.props.flatMap((prop) => {
    const season = seasonByVendor.get(prop.vendorGameId) ?? 2026;
    const fixture = fixtureId.get(gameKey(season, prop.date, prop.away, prop.home));
    const player = playerId.get(prop.playerId);
    if (!fixture || !player || fixtureStatus.get(fixture) !== "final") return [];
    const id = propMarketId.get(`${fixture}|${player}|${prop.stat}`);
    if (!id) return [];
    return [
      { market_id: id, sportsbook_id: 1, side: "over", line: prop.line, price_american: prop.over },
      { market_id: id, sportsbook_id: 1, side: "under", line: prop.line, price_american: prop.under },
    ];
  }));

  const reportedAt = saved.injuries.savedAt ?? new Date().toISOString();
  const events = await insertReturning<{ id: number; player_id: number }>(client, "availability_event", saved.injuries.entries.flatMap((entry) => {
    const player = playerId.get(entry.playerId);
    const team = teamId.get(entry.team);
    if (!player || !team) return [];
    return [{ league_id: 1, player_id: player, team_id: team, status: entry.status, note: entry.description, provider_id: 1, reported_at: reportedAt }];
  }), "id,player_id");
  await insertChunks(client, "player_availability_current", events.map((event) => ({
    player_id: event.player_id, status: saved.injuries.entries.find((entry) => playerId.get(entry.playerId) === event.player_id)?.status ?? "OUT", availability_event_id: event.id, updated_at: reportedAt,
  })));

  await insertChunks(client, "team_standing", saved.standings.flatMap((row) => {
    const team = teamId.get(row.abbr);
    if (!team) return [];
    return [{
      team_id: team, season_id: row.season, conference: row.conference, conference_rank: row.conferenceRank, wins: row.wins, losses: row.losses,
      home_wins: row.home?.wins ?? null, home_losses: row.home?.losses ?? null, away_wins: row.road?.wins ?? null, away_losses: row.road?.losses ?? null,
    }];
  }));
  await insertChunks(client, "team_season_average", saved.averages.flatMap((row) => {
    const team = teamId.get(row.team);
    if (!team) return [];
    return [{ season_id: row.season, team_id: team, category: row.category, type: row.type, stats: row.stats }];
  }));
  await insertChunks(client, "player_advanced", saved.advanced.flatMap((row) => {
    const game = gameOnNight.get(`${row.date}|${row.team}`);
    if (!game) return [];
    const fixture = fixtureId.get(gameKey(row.season, row.date, game.away, game.home));
    const player = playerId.get(row.playerId);
    const team = teamId.get(row.team);
    if (!fixture || !player || !team) return [];
    return [{ fixture_id: fixture, player_id: player, team_id: team, game_date: row.date, pace: row.pace, usage: row.usage }];
  }));
  await insertChunks(client, "player_shot_zone", saved.zones.flatMap((row) => {
    const game = gameOnNight.get(`${row.date}|${row.team}`);
    if (!game || game.season !== row.season) return [];
    const fixture = fixtureId.get(gameKey(row.season, row.date, game.away, game.home));
    const player = playerId.get(row.playerId);
    const team = teamId.get(row.team);
    if (!fixture || !player || !team) return [];
    return [{ fixture_id: fixture, player_id: player, team_id: team, game_date: row.date, zone: row.zone, fgm: row.fgm, fga: row.fga }];
  }));
  const splits = new Map<string, { player: number; season: number; zone: string; fgm: number; fga: number }>();
  for (const row of saved.zones) {
    const player = playerId.get(row.playerId);
    if (!player) continue;
    const key = `${player}|${row.season}|${row.zone}`;
    const have = splits.get(key) ?? { player, season: row.season, zone: row.zone, fgm: 0, fga: 0 };
    have.fgm += row.fgm;
    have.fga += row.fga;
    splits.set(key, have);
  }
  const attempts = new Map<string, number>();
  for (const row of splits.values()) {
    const key = `${row.player}|${row.season}`;
    attempts.set(key, (attempts.get(key) ?? 0) + row.fga);
  }
  await insertChunks(client, "player_shot_zone_split", [...splits.values()].map((row) => {
    const total = attempts.get(`${row.player}|${row.season}`) ?? 0;
    return {
      player_id: row.player,
      season_id: row.season,
      scope: "season",
      zone: row.zone,
      fgm: row.fgm,
      fga: row.fga,
      share_pct: total === 0 ? null : Math.round((row.fga / total) * 10000) / 100,
    };
  }));

  const revision = await bumpDataRevision(client);
  return {
    revision,
    counts: { fixtures: saved.schedule.length, playerGames: saved.logs.length, props: saved.props.length, injuries: saved.injuries.entries.length },
  };
}

/** Re-seed from the saved files. keep-current calls this after a file changes. */
export async function publishSavedNba(client: SupabaseClient, saved: SavedNba): Promise<number> {
  const result = await seedNbaDatabase(client, saved);
  return result.revision;
}
