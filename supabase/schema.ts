import { bigint, boolean, date, integer, jsonb, numeric, pgTable, primaryKey, smallint, text, timestamp } from "drizzle-orm/pg-core";

/** Drizzle mirror of supabase/migrations/0001_nba.sql. The SQL file is what gets applied. */

export const league = pgTable("league", {
  id: smallint("id").primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  sport: text("sport").notNull(),
  teamCount: smallint("team_count").notNull(),
  timezone: text("timezone").notNull(),
  isActive: boolean("is_active").notNull(),
  sortOrder: smallint("sort_order").notNull(),
});

export const season = pgTable("season", {
  id: smallint("id").primaryKey(),
  leagueId: smallint("league_id").notNull(),
  label: text("label").notNull(),
  shortLabel: text("short_label").notNull(),
  startsOn: date("starts_on"),
  endsOn: date("ends_on"),
  isCurrent: boolean("is_current").notNull(),
});

export const venue = pgTable("venue", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
});

export const team = pgTable("team", {
  id: integer("id").primaryKey(),
  leagueId: smallint("league_id").notNull(),
  slug: text("slug").notNull(),
  abbr: text("abbr").notNull(),
  city: text("city").notNull(),
  nickname: text("nickname").notNull(),
  fullName: text("full_name").notNull(),
  conference: text("conference"),
  primaryColor: text("primary_color").notNull(),
  logoKey: text("logo_key"),
  venueId: integer("venue_id"),
  isActive: boolean("is_active").notNull(),
});

export const player = pgTable("player", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  leagueId: smallint("league_id").notNull(),
  slug: text("slug").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  fullName: text("full_name").notNull(),
  position: text("position").notNull(),
  matchupPosition: text("matchup_position").notNull(),
  positionGroup: text("position_group").notNull(),
  headshotKey: text("headshot_key"),
  currentTeamId: integer("current_team_id"),
  isActive: boolean("is_active").notNull(),
});

export const rosterMembership = pgTable("roster_membership", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  playerId: bigint("player_id", { mode: "number" }).notNull(),
  teamId: integer("team_id").notNull(),
  seasonId: smallint("season_id").notNull(),
  startsOn: date("starts_on").notNull(),
});

export const sportsbook = pgTable("sportsbook", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  brandColor: text("brand_color").notNull(),
  brandOnColor: text("brand_on_color").notNull(),
});

export const provider = pgTable("provider", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
});

export const providerEntityMap = pgTable(
  "provider_entity_map",
  {
    providerId: smallint("provider_id").notNull(),
    entityType: text("entity_type").notNull(),
    providerKey: text("provider_key").notNull(),
    entityId: bigint("entity_id", { mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.providerId, table.entityType, table.providerKey] })],
);

export const statDefinition = pgTable(
  "stat_definition",
  {
    leagueId: smallint("league_id").notNull(),
    code: text("code").notNull(),
    label: text("label").notNull(),
  },
  (table) => [primaryKey({ columns: [table.leagueId, table.code] })],
);

export const fixture = pgTable("fixture", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  leagueId: smallint("league_id").notNull(),
  seasonId: smallint("season_id").notNull(),
  slug: text("slug").notNull(),
  slateDate: date("slate_date").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  status: text("status").notNull(),
  awayTeamId: integer("away_team_id").notNull(),
  homeTeamId: integer("home_team_id").notNull(),
  awayScore: smallint("away_score"),
  homeScore: smallint("home_score"),
  isNeutralSite: boolean("is_neutral_site"),
  awayHalves: jsonb("away_halves"),
  homeHalves: jsonb("home_halves"),
});

export const teamGame = pgTable(
  "team_game",
  {
    fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
    teamId: integer("team_id").notNull(),
    opponentTeamId: integer("opponent_team_id").notNull(),
    gameDate: date("game_date").notNull(),
    isHome: boolean("is_home").notNull(),
    pts: smallint("pts"),
    ptsAllowed: smallint("pts_allowed"),
  },
  (table) => [primaryKey({ columns: [table.fixtureId, table.teamId] })],
);

export const playerGame = pgTable(
  "player_game",
  {
    fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
    playerId: bigint("player_id", { mode: "number" }).notNull(),
    teamId: integer("team_id").notNull(),
    gameDate: date("game_date").notNull(),
    min: numeric("min"),
    pts: smallint("pts").notNull(),
    reb: smallint("reb").notNull(),
    ast: smallint("ast").notNull(),
  },
  (table) => [primaryKey({ columns: [table.fixtureId, table.playerId] })],
);

export const participation = pgTable(
  "participation",
  {
    fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
    playerId: bigint("player_id", { mode: "number" }).notNull(),
    status: text("status").notNull(),
  },
  (table) => [primaryKey({ columns: [table.fixtureId, table.playerId] })],
);

export const lineupVersion = pgTable("lineup_version", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
  teamId: integer("team_id").notNull(),
  version: smallint("version").notNull(),
  status: text("status").notNull(),
  source: text("source").notNull(),
  isCurrent: boolean("is_current").notNull(),
});

export const lineupSlot = pgTable(
  "lineup_slot",
  {
    lineupVersionId: bigint("lineup_version_id", { mode: "number" }).notNull(),
    slot: smallint("slot").notNull(),
    playerId: bigint("player_id", { mode: "number" }).notNull(),
    starter: boolean("starter").notNull(),
  },
  (table) => [primaryKey({ columns: [table.lineupVersionId, table.slot] })],
);

export const rankMetric = pgTable("rank_metric", {
  code: text("code").primaryKey(),
  leagueId: smallint("league_id").notNull(),
  label: text("label").notNull(),
});

export const teamRankSnapshot = pgTable(
  "team_rank_snapshot",
  {
    seasonId: smallint("season_id").notNull(),
    asOfDate: date("as_of_date").notNull(),
    window: text("window").notNull(),
    teamId: integer("team_id").notNull(),
    metricCode: text("metric_code").notNull(),
    position: text("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.seasonId, table.asOfDate, table.window, table.teamId, table.metricCode, table.position] })],
);

export const teamStanding = pgTable(
  "team_standing",
  {
    teamId: integer("team_id").notNull(),
    seasonId: smallint("season_id").notNull(),
    conference: text("conference"),
    conferenceRank: smallint("conference_rank"),
    wins: smallint("wins"),
    losses: smallint("losses"),
  },
  (table) => [primaryKey({ columns: [table.teamId, table.seasonId] })],
);

export const teamSeasonAverage = pgTable(
  "team_season_average",
  {
    seasonId: smallint("season_id").notNull(),
    teamId: integer("team_id").notNull(),
    category: text("category").notNull(),
    type: text("type").notNull(),
    stats: jsonb("stats").notNull(),
  },
  (table) => [primaryKey({ columns: [table.seasonId, table.teamId, table.category, table.type] })],
);

export const playerAdvanced = pgTable(
  "player_advanced",
  {
    fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
    playerId: bigint("player_id", { mode: "number" }).notNull(),
    pace: numeric("pace"),
    usage: numeric("usage"),
  },
  (table) => [primaryKey({ columns: [table.fixtureId, table.playerId] })],
);

export const market = pgTable("market", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
  marketType: text("market_type").notNull(),
  lineFeed: text("line_feed").notNull(),
  playerId: bigint("player_id", { mode: "number" }),
  statCode: text("stat_code"),
});

export const offerCurrent = pgTable(
  "offer_current",
  {
    marketId: bigint("market_id", { mode: "number" }).notNull(),
    sportsbookId: smallint("sportsbook_id").notNull(),
    side: text("side").notNull(),
    line: numeric("line").notNull(),
    priceAmerican: integer("price_american").notNull(),
  },
  (table) => [primaryKey({ columns: [table.marketId, table.sportsbookId, table.side, table.line] })],
);

export const offerChange = pgTable("offer_change", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  marketId: bigint("market_id", { mode: "number" }).notNull(),
  sportsbookId: smallint("sportsbook_id").notNull(),
  side: text("side").notNull(),
  line: numeric("line").notNull(),
  priceAmerican: integer("price_american").notNull(),
});

export const closingLine = pgTable("closing_line", {
  marketId: bigint("market_id", { mode: "number" }).notNull(),
  sportsbookId: smallint("sportsbook_id"),
  side: text("side").notNull(),
  line: numeric("line").notNull(),
  priceAmerican: integer("price_american").notNull(),
});

export const availabilityEvent = pgTable("availability_event", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  playerId: bigint("player_id", { mode: "number" }).notNull(),
  teamId: integer("team_id").notNull(),
  status: text("status").notNull(),
  note: text("note"),
});

export const playerAvailabilityCurrent = pgTable("player_availability_current", {
  playerId: bigint("player_id", { mode: "number" }).primaryKey(),
  status: text("status").notNull(),
  availabilityEventId: bigint("availability_event_id", { mode: "number" }),
});

export const playerShotZone = pgTable(
  "player_shot_zone",
  {
    fixtureId: bigint("fixture_id", { mode: "number" }).notNull(),
    playerId: bigint("player_id", { mode: "number" }).notNull(),
    zone: text("zone").notNull(),
    fgm: smallint("fgm").notNull(),
    fga: smallint("fga").notNull(),
  },
  (table) => [primaryKey({ columns: [table.fixtureId, table.playerId, table.zone] })],
);

export const playerShotZoneSplit = pgTable(
  "player_shot_zone_split",
  {
    playerId: bigint("player_id", { mode: "number" }).notNull(),
    seasonId: smallint("season_id").notNull(),
    scope: text("scope").notNull(),
    zone: text("zone").notNull(),
    fga: smallint("fga").notNull(),
    fgm: smallint("fgm").notNull(),
  },
  (table) => [primaryKey({ columns: [table.playerId, table.seasonId, table.scope, table.zone] })],
);

export const dataRevision = pgTable("data_revision", {
  id: smallint("id").primaryKey(),
  revision: bigint("revision", { mode: "number" }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});
