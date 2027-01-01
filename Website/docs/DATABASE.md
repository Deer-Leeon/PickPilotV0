# PickPilot database structure

This document describes how the PickPilot database is structured. The NBA tables the Studio pages need live in Supabase, created by `supabase/migrations/0001_nba.sql`. College uses the same tables, keyed by `league_id` 2, after `supabase/migrations/0003_cbb.sql`. The website does not read these tables. Its pages open from small files made from the saved JSON: `studio/files/<name>` in the private `nba-read` bucket, named by `studio/manifest.json`, with a copy of all of them in every deploy (see "How data reaches a page" in the README). Those files include one `game/{date}/{gameId}` tape per 2026-27 live or final game that saved plays. Plays stay off the NBA snapshot. `getNbaGameTape` is the repository read for one tape. `snapshot.json.gz` in the same bucket is the whole save, uploaded at most every 30 minutes, and is read only when a small file is missing everywhere. College keeps the same kind of copy in the private `cbb-read` bucket: small `studio/` files (`shell`, `search`, `season`, `polls`, `club-totals`, `club/{teamId}`, `game/{date}/{gameId}`, `props/{date}`, `leaders/{date}`) named by `studio/manifest.json`, plus `snapshot.json.gz` and `revision.json`. College publish uploads only files Storage does not already have, keeps those hashes if a run stops, and writes the snapshot after the Studio files, at most every 30 minutes. Studio college pages open from those small files. The college `season` file carries each club's conference, each game side's AP rank from the last poll published before tip, Neutral when the saved flag is true, the saved venue, and the saved line or none. The snapshot is read only when a small file is missing everywhere. The tables are a second copy of that data for later features: `Website/scripts/sync-supabase.mts` writes only the rows that changed since its last successful run, at most every 10 minutes, at most 14 nights a run, one run at a time, and waits longer after each failure, up to two hours. It compares against `table-sync.json.gz` in the updater's data folder (`vendor-samples/balldontlie/` on this Mac, `/data/balldontlie` when `PICKPILOT_DATA` is `/data`). College compares against `table-sync.json.gz` in `cbb-vendor/`. Both the publish and the table copy refuse to run unless this process holds `updater_lock`, the one-row table in `supabase/migrations/0002_updater_lock.sql`. Before writing, it reads back only what those rows name: their players' and games' ids, the games on their nights, the stored prices of games whose price changed, and closing lines for every final on a night being written (`src/data/tableNeeds.ts`). A game that just ended often changes only its schedule row, so that lookup also names the players on those finals' props. `data_revision` holds the published revision, in seconds since 1970, as an extra signal to an open page; the revision a page trusts comes from the manifest. Without the keys, and in tests, the same files are worked out from the saved NBA files in `src/data/fixtures/nba/`. College mockups stay on `src/data/fixtures/cbb/`. Tests keep reading that seed even when Supabase keys are set. Public URLs keep the current slugs (`nyk-bos`, `jayson-tatum`); BallDontLie ids live in `provider_entity_map`. College BallDontLie ids use provider `balldontlie_ncaab`. A college team slug is the ESPN id, because abbreviations repeat. Per-game shot zones live in `player_shot_zone`, because Players still reads one row per date; `player_shot_zone_split` holds the season totals rebuilt from those rows. `real-schedule.json` holds 2026-27 and 2025-26. A 2025-26 row carries `season: 2025`, with its tip time and final score. A 2026-27 row leaves `season` off. The site's slate is 2026-27. 2025-26 stays in the file for a player's earlier games, and `?season=2025` does not switch the slate. A final with no saved score is not in the file.

It extends the outline in section 6 of `../../docs/Tech_Stack_and_Plan.md` with the tables the first NBA screens need: shot zone, shot type and play type splits, defense-versus-position rank snapshots, prop grades, the filter catalog, similar-player comparisons, and research slips with legs.

Contents:

1. [How to read this document](#1-how-to-read-this-document)
2. [Conventions](#2-conventions)
3. [Relationship diagram](#3-relationship-diagram)
4. [Tables](#4-tables)
5. [Which screen reads which table](#5-which-screen-reads-which-table)
6. [Stored or computed](#6-stored-or-computed)
7. [Build order: Phase 1 and later](#7-build-order-phase-1-and-later)
8. [How the saved files differ from this design](#8-how-the-saved-files-differ-from-this-design)
9. [Open decisions](#9-open-decisions)

---

## 1. How to read this document

- The database is **PostgreSQL** (Supabase), with the schema written in Drizzle, as the tech plan specifies. Types below are Postgres types.
- Each table lists its columns, keys and indexes. **PK** is the primary key, **FK** a foreign key, **UQ** a unique constraint.
- Each table has a **Phase** tag that says when it is first needed. The phases are the ones in section 9.3 of the tech plan (Phase 1 Foundation, Phase 2 Games, Phase 3 Players, Phase 4 Pilot, Phase 5 News).
- The TypeScript shapes the screens read are in `src/data/types.ts`. Section 5 maps each screen and each repository function to the tables behind it.

## 2. Conventions

### Naming

- Table and column names are `snake_case`, tables are singular (`player_game`, not `player_games`).
- Foreign keys are named `<table>_id`.
- Enumerations are Postgres `enum` types named `<meaning>_enum`, listed with each table. Catalog values that change with product decisions (stats, filters, rank metrics, sportsbooks) are lookup tables instead, so adding one is a row, not a migration.

### Identity

| Kind of row | Primary key | Why |
| --- | --- | --- |
| Sports data (teams, players, fixtures, markets, stats) | `bigint generated always as identity` | Compact, fast joins, high volume |
| Anything a user owns (profiles, slips, share links) | `uuid` (`gen_random_uuid()`) | Cannot be guessed or enumerated |
| Lookup catalogs (stat, filter, rank metric) | Short `text` code such as `PTS` or `dvp` | The code is also what the URL and the front-end use |

- Teams, players and fixtures also carry a `slug` for URLs (`bos`, `jayson-tatum`, `2026-11-13-nyk-bos`). Slugs are unique within a league and never reused. The numeric id is what other tables reference.
- **No provider id is ever stored on a domain table.** Every BallDontLie, Odds API or RotoWire id goes through `provider_entity_map`. This is what prevents one game's card from showing another game's markets.

### Time

- Instants are `timestamptz`, stored in UTC.
- A game's calendar day is a separate `date` column (`slate_date`) in the league's own time zone (Eastern for the NBA), so a 10:30 PM Pacific tip stays on the right slate.
- Every row written by the worker has `created_at` and `updated_at`. Tables that hold provider data also have `source_updated_at`, the provider's own timestamp, because the blueprint requires a "last updated" time on every source.

### Numbers

- American odds are `integer` (`-110`, `+164`). Decimal odds and implied probability are computed.
- Lines on offers, price changes and closing lines are `numeric(7,2)` (`28.5`, `-4.5`, `35.15`), widened by `supabase/migrations/0004_line_precision.sql` because Underdog posts fantasy lines with two decimals. Other lines are `numeric(6,1)`.
- Counting stats are `smallint`. Minutes are `numeric(4,1)`.
- Percentages are stored as the counts behind them wherever possible (`fgm`, `fga`) and computed on read. Where a percentage is itself the fact (usage rate), it is `numeric(5,2)` in percent.
- Ranks are `smallint`, 1 to the number of teams in the league.

### Missing data

- **Missing is `NULL`, never `0`.** A player who did not play has a `participation` row and no `player_game` row. A played game with zero points is a `player_game` row with `pts = 0`.
- A stat a provider does not supply is `NULL` and the screen shows "Unavailable".

### History

- Facts that change over time and that research depends on are **append-only**: price changes, availability events, lineup versions, rank snapshots. Rows are never updated in place; the newest row wins.
- Nothing is hard-deleted except user data on an account deletion request.

### Sport-specific stats

- `player_game` and `team_game` have typed columns for the stats every basketball screen uses, plus a `stats jsonb` column for the rest. The keys allowed in `stats` are defined per league in the `sports-config` package and validated when the worker writes.
- Other sports add their own typed columns later or live in `stats` until a screen needs to filter on them.

### Rank direction

One rule, applied everywhere, so a filter never has to know which way a metric points:

| Kind of metric | Rank 1 | Last rank |
| --- | --- | --- |
| Defense (what a team allows) | Toughest matchup for an opposing player | Softest matchup |
| Tempo (pace), when used as a matchup filter | Slowest | Fastest |
| Offense (what a team produces) | Best | Worst |

The front-end constant `SOFT_RANK_THRESHOLD` (20) and the "Tough / All / Soft" presets in `src/lib/research/matchup.ts` rely on this.

---

## 3. Relationship diagram

Only the main relationships are drawn. Lookup tables and user tables are listed in section 4.

```mermaid
erDiagram
    league ||--o{ season : has
    league ||--o{ team : has
    league ||--o{ player : has
    team ||--o{ roster_membership : lists
    player ||--o{ roster_membership : "plays for"
    season ||--o{ fixture : schedules
    venue ||--o{ fixture : hosts
    team ||--o{ fixture : "home or away"

    fixture ||--|{ team_game : "one per team"
    fixture ||--o{ player_game : "one per player who played"
    fixture ||--o{ participation : "one per rostered player"
    fixture ||--o{ lineup_version : "expected or confirmed"
    lineup_version ||--|{ lineup_slot : contains
    fixture ||--o{ shot_event : records
    player ||--o{ player_game : logs
    player ||--o{ shot_event : takes

    team ||--o{ team_rank_snapshot : "ranked on each date"
    rank_metric ||--o{ team_rank_snapshot : measures
    player ||--o{ player_shot_zone_split : has
    player ||--o{ player_shot_type_split : has
    player ||--o{ player_play_type_split : has
    player ||--o{ player_similarity : "is compared with"

    fixture ||--o{ market : offers
    stat_definition ||--o{ market : "is about"
    market ||--o{ offer_current : "priced by"
    market ||--o{ offer_change : "price history"
    market ||--o{ closing_line : "closed at"
    market ||--o{ prop_grade : "graded as"
    sportsbook ||--o{ offer_current : quotes

    player ||--o{ availability_event : "is reported in"
    rank_metric ||--o{ filter_definition : "is used by"

    user_profile ||--o{ slip : owns
    slip ||--|{ slip_leg : contains
    market ||--o{ slip_leg : "is saved as"
    user_profile ||--o{ user_sportsbook : selects
    sportsbook ||--o{ user_sportsbook : "is selected in"
```

---

## 4. Tables

### 4.1 Reference data

#### `league` · Phase 1

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `smallint` PK | |
| `slug` | `text` UQ | `nba`. First URL segment. |
| `name` | `text` | `NBA` |
| `sport` | `sport_enum` | `basketball`, `baseball`, `football` |
| `team_count` | `smallint` | 30. Also the worst possible rank. |
| `timezone` | `text` | `America/New_York`. Defines `slate_date`. |
| `is_active` | `boolean` | Hidden from the league switcher when false. |
| `sort_order` | `smallint` | |

#### `season` · Phase 1

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `smallint` PK | |
| `league_id` | `smallint` FK → `league` | |
| `label` | `text` | `2026-27` |
| `short_label` | `text` | `'26-'27`, used on window toggles |
| `starts_on`, `ends_on` | `date` | |
| `is_current` | `boolean` | One per league |

UQ (`league_id`, `label`).

#### `venue` · Phase 1

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `integer` PK | |
| `name`, `city`, `region`, `country` | `text` | |
| `timezone` | `text` | |
| `roof` | `roof_enum` | `indoor`, `open`, `retractable`. Weather only applies to the last two. |
| `orientation_deg` | `smallint` NULL | Field orientation, for wind in baseball and football |
| `latitude`, `longitude` | `numeric(8,5)` NULL | For forecasts |

#### `team` · Phase 1

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `integer` PK | |
| `league_id` | `smallint` FK → `league` | |
| `slug` | `text` | `bos` |
| `abbr` | `text` | `BOS` |
| `city`, `nickname`, `full_name` | `text` | `Boston`, `Celtics`, `Boston Celtics` |
| `conference`, `division` | `text` NULL | |
| `primary_color` | `text` | Hex. Used for ambient glows only. |
| `logo_key` | `text` NULL | Key into image storage. Never a URL. |
| `venue_id` | `integer` FK → `venue` NULL | Home arena |
| `is_active` | `boolean` | |

UQ (`league_id`, `slug`). NBA also keeps UQ (`league_id`, `abbr`). College abbreviations repeat, so a college team is unique by slug, the ESPN id.

#### `player` · Phase 1

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `league_id` | `smallint` FK → `league` | |
| `slug` | `text` | `jayson-tatum`. A second player with the same name gets a suffix. |
| `first_name`, `last_name`, `full_name` | `text` | |
| `suffix` | `text` NULL | `Jr.`, `II` |
| `position` | `text` | Listed position: `PG`, `SG`, `SF`, `PF`, `C`, `G`, `F` |
| `matchup_position` | `text` | One of the five positions that defense-versus-position ranks exist for |
| `position_group` | `text` | `guards`, `wings`, `bigs`. Used for similar-player comparisons. |
| `height_cm`, `weight_kg` | `smallint` NULL | |
| `birth_date` | `date` NULL | |
| `headshot_key` | `text` NULL | Key into image storage |
| `current_team_id` | `integer` FK → `team` NULL | Copy of the open `roster_membership`, for quick reads |
| `is_active` | `boolean` | |

UQ (`league_id`, `slug`). Index on `current_team_id`. Trigram index on `full_name` for search.

#### `roster_membership` · Phase 1

Who was on which team and when. Needed because players are traded and a past game must show the team they played for that night.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `player_id` | `bigint` FK → `player` | |
| `team_id` | `integer` FK → `team` | |
| `season_id` | `smallint` FK → `season` | |
| `starts_on` | `date` | |
| `ends_on` | `date` NULL | NULL while current |
| `jersey_number` | `text` NULL | |
| `depth_role` | `text` | `starter`, `bench`. The usual role; tonight's lineup comes from `lineup_version`. |
| `depth_order` | `smallint` | Order within the role |

Index (`team_id`, `ends_on`), index (`player_id`, `starts_on`).

#### `sportsbook` · Phase 1

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `smallint` PK | |
| `code` | `text` UQ | `FD`, `DK`, `MGM`, `CZR`, `PIN`, `FAN`, `BR`, `PRX`, `BAL`, `BW`, `RB`, `PP`, `UD`. Shown next to prices. Ids 1 to 13 in that order (`src/data/sportsbookRows.ts`). The table sync adds missing rows before it writes a prop from a book other than FanDuel. |
| `name` | `text` | `FanDuel` |
| `logo_key` | `text` NULL | |
| `brand_color` | `text` | Hex fill of the book's tile beside a price |
| `brand_on_color` | `text` | Hex text colour on that fill, at least 4.5:1 contrast |
| `deep_link_template` | `text` NULL | |
| `is_default` | `boolean` | In the default selection for a new visitor |
| `is_active` | `boolean` | |
| `sort_order` | `smallint` | |

#### `provider` and `provider_entity_map` · Phase 1

`provider`: `id smallint` PK, `code text` UQ (`balldontlie`, `the_odds_api`, `rotowire`, `x`, `nws`), `name`.

`provider_entity_map`:

| Column | Type | Notes |
| --- | --- | --- |
| `provider_id` | `smallint` FK → `provider` | |
| `entity_type` | `entity_type_enum` | `league`, `team`, `player`, `fixture`, `venue`, `sportsbook`, `market` |
| `provider_key` | `text` | The provider's id, as text |
| `entity_id` | `bigint` | Our id in the table named by `entity_type` |
| `confidence` | `text` | `exact`, `matched_by_name`, `manual` |
| `created_at` | `timestamptz` | |

PK (`provider_id`, `entity_type`, `provider_key`). Index (`entity_type`, `entity_id`).

#### `stat_definition` · Phase 1

The stats a prop can be posted on, per league. Mirrors `STAT_FAMILIES` in `src/lib/research/stats.ts`. `src/data/statRows.ts` builds the rows. The seed writes them, and the table sync upserts them before it writes a prop for a stat beyond the first eight.

| Column | Type | Notes |
| --- | --- | --- |
| `league_id` | `smallint` FK → `league` | |
| `code` | `text` | `PTS`, `REB`, `AST`, `3PM`, `FTA`, `TOV`, `PR`, `PA`, `RA`, `PRA`, `DD`, `TD`, `STL`, `BLK`, `SB`, `PF`, `FSPP`, `FSUD`, `Q1PTS`, `Q1REB`, `Q1AST`, `H1PTS` |
| `label` | `text` | `Points`, `Pts+Reb+Ast` |
| `short_label` | `text` | `PTS`, `P+R+A` |
| `kind` | `text` | `counting`, `combo`, `weighted` (fantasy scores), `yes_no` |
| `components` | `text[]` | The box score fields the stat reads: `{pts,reb,ast}`. A `yes_no` lists the five it counts. `q1p`, `q1r`, `q1a` and `h1p` come from the quarters in `player_game.stats`. |
| `sort_order` | `smallint` | Order in the stat menus |
| `is_active` | `boolean` | |

PK (`league_id`, `code`).

---

### 4.2 Schedule and results

#### `fixture` · Phase 1

One game. Called "game" on screen and `Game` in the front-end types.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `league_id` | `smallint` FK → `league` | |
| `season_id` | `smallint` FK → `season` | |
| `slug` | `text` | `2026-11-13-nyk-bos` (date, away, home; `-g2` for a doubleheader) |
| `season_phase` | `season_phase_enum` | `preseason`, `regular`, `play_in`, `playoffs` |
| `slate_date` | `date` | Calendar day in the league's time zone |
| `starts_at` | `timestamptz` | |
| `status` | `fixture_status_enum` | `scheduled`, `live`, `final`, `postponed`, `cancelled` |
| `away_team_id`, `home_team_id` | `integer` FK → `team` | |
| `venue_id` | `integer` FK → `venue` | |
| `is_neutral_site` | `boolean` | Null when the feed did not post the flag. NBA rows keep the default false. |
| `away_halves` | `jsonb` | College half and overtime scores, when posted |
| `home_halves` | `jsonb` | College half and overtime scores, when posted |
| `doubleheader_no` | `smallint` NULL | Baseball |
| `network` | `text` NULL | `TNT` |
| `away_score`, `home_score` | `smallint` NULL | NULL until the game starts |
| `period` | `smallint` NULL | Current or last period |
| `source_updated_at` | `timestamptz` | |

UQ (`league_id`, `slug`). Index (`league_id`, `slate_date`), the slate query. Index (`home_team_id`, `starts_at`), index (`away_team_id`, `starts_at`).

#### `team_game` · Phase 1

One row per team per finished game. Two rows per fixture.

| Column | Type | Notes |
| --- | --- | --- |
| `fixture_id` | `bigint` FK → `fixture` | |
| `team_id` | `integer` FK → `team` | |
| `opponent_team_id` | `integer` FK → `team` | |
| `game_date` | `date` | Copy of `fixture.slate_date`, for ordering without a join |
| `is_home` | `boolean` | |
| `rest_days` | `smallint` | Full days off before the game. 0 is the second night of a back-to-back. |
| `won` | `boolean` | |
| `pts`, `pts_allowed` | `smallint` | |
| `pts_h1`, `pts_q1`, `opp_pts_h1`, `opp_pts_q1` | `smallint` NULL | For first-half and first-quarter trends |
| `fgm`, `fga`, `fg3m`, `fg3a`, `ftm`, `fta` | `smallint` | |
| `oreb`, `dreb`, `ast`, `tov`, `stl`, `blk`, `pf` | `smallint` | |
| `paint_pts`, `fastbreak_pts` | `smallint` NULL | |
| `possessions` | `numeric(5,1)` NULL | |
| `close_spread` | `numeric(6,1)` NULL | This team's closing spread (`-4.5`) |
| `close_total` | `numeric(6,1)` NULL | |
| `close_h1_spread`, `close_q1_total` | `numeric(6,1)` NULL | |
| `ats_result`, `h1_ats_result` | `graded_enum` NULL | `win`, `loss`, `push` |
| `ou_result`, `q1_ou_result` | `ou_enum` NULL | `over`, `under`, `push` |
| `stats` | `jsonb` | Anything else the provider sends |

PK (`fixture_id`, `team_id`). Index (`team_id`, `game_date desc`).

The trend records on the Game lines page ("8-3 ATS", "9-3 1H ATS") are counts over these result columns. Pushes are left out of both sides.

#### `player_game` · Phase 1

One row per player per game **in which he played**. This is the table every chart and filter is built on.

| Column | Type | Notes |
| --- | --- | --- |
| `fixture_id` | `bigint` FK → `fixture` | |
| `player_id` | `bigint` FK → `player` | |
| `team_id`, `opponent_team_id` | `integer` FK → `team` | The team he played for that night |
| `game_date` | `date` | |
| `is_home` | `boolean` | |
| `started` | `boolean` | |
| `rest_days` | `smallint` | Copied from his team's `team_game` row |
| `min` | `numeric(4,1)` | |
| `pts`, `reb`, `oreb`, `dreb`, `ast`, `stl`, `blk`, `tov`, `pf` | `smallint` | |
| `fgm`, `fga`, `fg3m`, `fg3a`, `ftm`, `fta` | `smallint` | `fg3m` is the "3PM" stat |
| `plus_minus` | `smallint` NULL | |
| `usg_pct` | `numeric(5,2)` NULL | Usage rate |
| `stats` | `jsonb` | Other stats, validated by `sports-config`. The NBA sync writes `stl`, `blk`, `q1` and `q2` here. A quarter is `[pts, reb, ast]`, or `null` when he sat it out. A key is absent until it is known. |

PK (`fixture_id`, `player_id`). Index (`player_id`, `game_date desc`), the game-log query. Index (`team_id`, `fixture_id`).

Combination stats (Pts+Ast, Pts+Reb+Ast, Stl+Blk), fantasy scores, first-half points, double-doubles and triple-doubles are **not** stored. They are computed from these fields by `getStatValue` in `src/lib/research/stats.ts`, which returns `null` when a field is missing.

#### `participation` · Phase 1

One row per rostered player per game, whether he played or not. This is what makes "with or without a teammate" filters possible and keeps a missed game from being read as a zero.

| Column | Type | Notes |
| --- | --- | --- |
| `fixture_id` | `bigint` FK → `fixture` | |
| `player_id` | `bigint` FK → `player` | |
| `team_id` | `integer` FK → `team` | |
| `status` | `participation_enum` | `played`, `dnp_coach`, `inactive_injury`, `inactive_rest`, `not_with_team`, `suspended` |
| `reason` | `text` NULL | "Left ankle surgery" |
| `availability_event_id` | `bigint` FK → `availability_event` NULL | The report that explained the absence |

PK (`fixture_id`, `player_id`). Index (`team_id`, `fixture_id`), index (`player_id`, `status`).

The front-end fields `PlayerGameLogEntry.teammatesOut` and `PlayerGameLogEntry.teammatesWith` are the site ids of teammates inside tenure on that team who sat or played that night. A teammate played when he has a box row with minutes above 0. He sat when the team played and he did not: zero minutes, a blank minute, or no row on the sheet. Tenure on that team that season runs from his first box row to his last, including a 0-minute row. Games outside tenure sit on neither list. `opponentLogoKey` is that opponent's logo key, copied onto the log row from `team`. `PlayerResearch.gameLog` is the completed games in the season on screen. A game from another season is not in it. `priorLog` is 2025-26 and `olderLog` is 2024-25, each oldest first, missed games left out. None of these is its own column.

#### `lineup_version` and `lineup_slot` · Phase 2

Expected and confirmed starting lineups. Each change is a new version.

`lineup_version`:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `fixture_id` | `bigint` FK → `fixture` | |
| `team_id` | `integer` FK → `team` | |
| `version` | `smallint` | Counts up from 1 per fixture and team |
| `status` | `lineup_status_enum` | `projected`, `confirmed` |
| `provider_id` | `smallint` FK → `provider` | |
| `reported_at` | `timestamptz` | |
| `is_current` | `boolean` | True on the newest version only |

UQ (`fixture_id`, `team_id`, `version`). Partial unique index on (`fixture_id`, `team_id`) where `is_current`.

`lineup_slot`: `lineup_version_id` FK, `slot smallint` (1 to 5), `position text`, `player_id` FK. PK (`lineup_version_id`, `slot`).

---

### 4.3 Ranks and splits

#### `rank_metric` · Phase 1

The catalog of everything teams are ranked on.

| Column | Type | Notes |
| --- | --- | --- |
| `code` | `text` PK | See the list below |
| `league_id` | `smallint` FK → `league` | |
| `label` | `text` | "Def vs PnR Ball Handler" |
| `side` | `text` | `defense`, `offense`, `tempo`. Sets the rank direction (section 2). |
| `dimension` | `text` | `team`, `position`, `zone`, `shot_type`, `play_type` |
| `by_position` | `boolean` | True for defense-versus-position: one rank per position |
| `source` | `text` | `box_score`, `shot_events`, `tracking`. `tracking` needs a licensed feed. |
| `unit` | `text` | `per_game`, `per_100`, `pct`, `ppp` |

Metrics the first screens need, with the name the front-end uses (`OppRankMetric` in `src/data/types.ts`):

| Code | Front-end key | Source |
| --- | --- | --- |
| `def_vs_pos_pts` | `dvp` (per position) | box score |
| `def_rating` | `defRtg` | box score |
| `pace` | `pace` | box score |
| `def_ft_rate` | `ftRate` | box score |
| `def_reb_allowed` | `rebAllowed` | box score |
| `def_paint_pts` | `paintPts` | box score |
| `def_zone_atb3`, `def_zone_rim`, `def_zone_mid`, `def_zone_paint`, `def_zone_lc3`, `def_zone_rc3`, `def_zone_corner3` | `zoneAtb3`, `zoneRim`, `corner3`, and the shot-zone module | shot events |
| `def_pull_up`, `def_catch_shoot` | `pullUp`, `catchShoot` | shot events, if the feed labels shot type; otherwise tracking |
| `def_pnr_handler`, `def_iso`, `def_transition`, `def_spot_up`, `def_post_up` | `pnr`, `iso`, `transition`, and the play-type module | tracking |
| `off_rating`, `off_pts`, `off_fg_pct`, `off_fg3_pct`, `off_fg3m`, `off_reb`, `off_ast`, `off_tov` | radar and stat bars | box score |
| `def_pts`, `def_fg_pct`, `def_fg3_pct`, `def_ast`, `def_tov_forced` | stat bars | box score |

#### `team_rank_snapshot` · Phase 1

Every team's value and rank on every metric, **as it stood on each date**. A filter on a game played on October 28 must use the opponent's rank on October 28, not today's.

| Column | Type | Notes |
| --- | --- | --- |
| `season_id` | `smallint` FK → `season` | |
| `as_of_date` | `date` | Ranks after all games up to and including this date |
| `window` | `stat_window_enum` | `season`, `l3`, `l5`, `l10`, `l20`. A club with fewer games than the window gets no row for it |
| `team_id` | `integer` FK → `team` | |
| `metric_code` | `text` FK → `rank_metric` | |
| `position` | `text` | `PG` to `C` for by-position metrics, `ALL` otherwise |
| `value` | `numeric(8,3)` | The number being ranked |
| `rank` | `smallint` | 1 to `league.team_count`. Ties share the better rank. |
| `games` | `smallint` | Games behind the value |

PK (`season_id`, `as_of_date`, `window`, `team_id`, `metric_code`, `position`). Index (`team_id`, `metric_code`, `position`, `as_of_date desc`). Partition by `season_id`.

Size: about 30 teams × 45 metric rows × 5 windows × 170 dates, roughly 1.1 million rows a season. Only dates on which at least one game was played get a snapshot.

Read by: the rank badges in the filter drawer, the trend line on the hit-rate chart, the opponent rank on each shot zone, shot type and play type, the radar chart and the stat bars.

#### `shot_event` · Phase 3

One row per field-goal attempt, from play-by-play.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `fixture_id` | `bigint` FK → `fixture` | |
| `player_id` | `bigint` FK → `player` | |
| `team_id`, `opponent_team_id` | `integer` FK → `team` | |
| `period` | `smallint` | |
| `clock_seconds` | `smallint` | Seconds left in the period |
| `x`, `y` | `numeric(5,1)` | Court coordinates in feet from the basket |
| `distance_ft` | `numeric(4,1)` | |
| `zone` | `shot_zone_enum` | `atb3`, `rim`, `mid`, `lc3`, `rc3`, `paint`: the six zones on the court map |
| `shot_type` | `shot_type_enum` NULL | `pull_up`, `catch_shoot`, `rim`, `other`. NULL when the feed does not say. |
| `is_three` | `boolean` | |
| `made` | `boolean` | |
| `assist_player_id` | `bigint` FK → `player` NULL | |

Index (`player_id`, `fixture_id`). Index (`opponent_team_id`, `zone`, `fixture_id`). Partition by season.

#### `player_shot_zone_split` · Phase 3

A player's shots by zone, rebuilt from `shot_event` after each of his games.

| Column | Type | Notes |
| --- | --- | --- |
| `player_id` | `bigint` FK → `player` | |
| `season_id` | `smallint` FK → `season` | |
| `scope` | `text` | `season`, `l5`, `l10` |
| `zone` | `shot_zone_enum` | |
| `fga`, `fgm` | `smallint` | |
| `share_pct` | `numeric(5,2)` | Share of his attempts. A scope sums to 100. |
| `through_fixture_id` | `bigint` FK → `fixture` | Last game included. Also the bundle version. |

PK (`player_id`, `season_id`, `scope`, `zone`).

#### `player_shot_type_split` · Phase 3

Same shape for shot types.

| Column | Type | Notes |
| --- | --- | --- |
| `player_id`, `season_id`, `scope` | as above | |
| `shot_type` | `shot_type_enum` | |
| `fga`, `fgm`, `fg3m` | `smallint` | |
| `pts` | `smallint` | Points scored on these shots |
| `games` | `smallint` | To turn `pts` into points per game |
| `share_pct` | `numeric(5,2)` | |
| `through_fixture_id` | `bigint` | |

PK (`player_id`, `season_id`, `scope`, `shot_type`). Effective field-goal percentage is computed from `fgm`, `fg3m` and `fga`.

#### `player_play_type_split` · Later (needs a licensed tracking feed)

| Column | Type | Notes |
| --- | --- | --- |
| `player_id`, `season_id`, `scope` | as above | |
| `play_type` | `play_type_enum` | `pnr_handler`, `iso`, `transition`, `spot_up`, `post_up` |
| `possessions` | `smallint` | |
| `pts` | `smallint` | |
| `games` | `smallint` | |
| `share_pct` | `numeric(5,2)` | |
| `provider_id` | `smallint` FK → `provider` | Play types are a vendor's judgment, so the source is recorded |
| `through_fixture_id` | `bigint` | |

PK (`player_id`, `season_id`, `scope`, `play_type`). Points per possession is computed.

Defensive play types, by club and season, come from NBA.com's unofficial stats feed and are saved as `real-play-type-defense.json`, for the chart filters only. BallDontLie has the offensive side alone. This player table stays empty and the module shows "Unavailable" until a tracking provider is licensed. The module is titled "Play Types"; the name "Synergy" from the prototype is a vendor's brand and should only appear if that vendor is the licensed source.

#### `team_standing` · Phase 1

The current record per team, kept by the worker so the slate does not count games on every request.

| Column | Type | Notes |
| --- | --- | --- |
| `team_id` | `integer` FK → `team` | |
| `season_id` | `smallint` FK → `season` | |
| `wins`, `losses` | `smallint` | |
| `home_wins`, `home_losses`, `away_wins`, `away_losses` | `smallint` | |
| `streak` | `smallint` | Positive for wins, negative for losses |
| `through_fixture_id` | `bigint` | |

PK (`team_id`, `season_id`).

---

### 4.4 Markets and prices

#### `market` · Phase 1

One thing that can be bet on in one game: Boston's spread, the game total, Jayson Tatum's points. The line is **not** on this table, because each book posts its own line and alternates.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `fixture_id` | `bigint` FK → `fixture` | |
| `market_type` | `market_type_enum` | `spread`, `total`, `moneyline`, `player_prop`, `team_total` |
| `period` | `period_enum` | `game`, `h1`, `h2`, `q1`, `q2`, `q3`, `q4` |
| `team_id` | `integer` FK → `team` NULL | For team markets |
| `player_id` | `bigint` FK → `player` NULL | For player props |
| `stat_code` | `text` NULL | FK → `stat_definition`. For player props. |
| `line_feed` | `text` | The provider: `bdl` for BallDontLie, `odds` for the Odds API. |
| `is_featured` | `boolean` | The prop shown beside the player in lineups and rotation tables. Set by the worker: points if posted, otherwise the player's most-bet market. |
| `settlement_basis` | `text` NULL | Book rule that affects grading, such as "overtime included" |
| `created_at` | `timestamptz` | |

UQ (`fixture_id`, `market_type`, `period`, `team_id`, `player_id`, `stat_code`) with NULLs treated as equal. Index (`fixture_id`), index (`player_id`, `fixture_id`).

#### `offer_current` · Phase 1

The live price board: one row per market, book, side and line. Redis holds the hot copy the API serves; this table is its durable mirror.

| Column | Type | Notes |
| --- | --- | --- |
| `market_id` | `bigint` FK → `market` | |
| `sportsbook_id` | `smallint` FK → `sportsbook` | |
| `side` | `side_enum` | `over`, `under`, `home`, `away`, `yes`, `no` |
| `line` | `numeric(7,2)` | 0 for moneylines. A double-double or triple-double is 0.5. A milestone is half a point under its number (2+ is 1.5). |
| `price_american` | `integer` NULL | NULL on a pick'em side, which has no price |
| `is_primary` | `boolean` | The book's main line, as opposed to an alternate |
| `is_suspended` | `boolean` | |
| `deep_link` | `text` NULL | |
| `quoted_at` | `timestamptz` | The provider's timestamp |

PK (`market_id`, `sportsbook_id`, `side`, `line`). Index (`market_id`).

For an NBA player prop the sync writes only the book the site shows. When that book changes, the earlier book's last rows stay beside the new one's. Only the sides offered are written, so a yes or no and a milestone have one `over` row.

#### `offer_change` · Phase 1

Price history. A row is written only when a price or line changes.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `market_id`, `sportsbook_id`, `side`, `line`, `price_american` | as above | The new values |
| `changed_at` | `timestamptz` | |

Partition by month on `changed_at`. Index (`market_id`, `changed_at`). Append-only. BallDontLie keeps no prop history, so this archive is the only record of past lines. Nothing is added once a game has started, except the last price from before tip when it is copied late; that row is dated at the tip. For games on or before 23 Dec 2026, a row dated after the tip can be an in-play or opening price, or a last move that was copied late.

#### `closing_line` · Phase 1

The last primary line and price before the game started, per book, plus one consensus row. Written when a game becomes final, from saved prices marked `live`, whether or not a price changed. A game without one has no closing line; its opening price is never used. The BallDontLie rows start on 21 Dec 2026, and that night's props were last seen 17 to 87 minutes before tip.

| Column | Type | Notes |
| --- | --- | --- |
| `market_id` | `bigint` FK → `market` | |
| `sportsbook_id` | `smallint` FK → `sportsbook` NULL | NULL is the consensus row |
| `side` | `side_enum` | |
| `line` | `numeric(7,2)` | |
| `price_american` | `integer` NULL | |
| `captured_at` | `timestamptz` | |

UQ (`market_id`, `sportsbook_id`, `side`).

Read by: `team_game` grading (against the spread, over/under), historical game lines, and the Similar Players module, which needs the line each comparable player faced on the night.

#### `prop_grade` · Phase 3

The letter grade next to a prop. The front-end never calculates a grade; it only colours the one it receives (`src/lib/research/grades.ts`).

| Column | Type | Notes |
| --- | --- | --- |
| `market_id` | `bigint` FK → `market` | |
| `side` | `side_enum` | |
| `line` | `numeric(6,1)` | The line the grade was computed for |
| `grade` | `grade_enum` | `A`, `A-`, `B+`, `B`, `C`, `D+`, `D`, `F` |
| `score` | `numeric(5,2)` | The number behind the letter, 0 to 100 |
| `inputs` | `jsonb` | What went in: hit rates by sample, opponent ranks, minutes outlook |
| `model_version` | `text` | The written formula's version |
| `computed_at` | `timestamptz` | |

PK (`market_id`, `side`, `line`, `model_version`). The formula has to be written down and published before this table is filled; the blueprint does not allow an unexplained rating.

---

### 4.5 Research catalogs and comparisons

#### `filter_definition` · Phase 3

The 22 matchup filters. Mirrors `FILTER_DEFS` in `src/lib/research/filters.ts`. Keeping them in a table lets a filter be switched off, reordered or limited to paid plans without a release.

| Column | Type | Notes |
| --- | --- | --- |
| `code` | `text` PK | `dvp`, `pnr`, `min_34`, `home_split`, … The same code appears in the page URL (`?filters=dvp:18-30`). |
| `league_id` | `smallint` FK → `league` | |
| `category` | `text` | `opp`, `zones`, `workload`, `splits`: the tabs in the drawer |
| `group_label` | `text` | "Opponent Matchup Ranks" |
| `rule_kind` | `text` | `opp_rank`, `min_stat`, `head_to_head`, `home`, `away`, `without_teammate`, `rested` |
| `rank_metric_code` | `text` FK → `rank_metric` NULL | For `opp_rank` rules |
| `stat_field` | `text` NULL | For `min_stat` rules: `min`, `fga`, `usg_pct` |
| `threshold` | `numeric(6,1)` NULL | For `min_stat` rules: 34, 20, 30 |
| `default_min`, `default_max` | `smallint` NULL | Rank window applied when the filter is first switched on |
| `name_template` | `text` | "Def vs Position ({position})" |
| `short_name_template` | `text` | "Def vs {position}" |
| `description_template` | `text` | |
| `min_tier` | `text` | `free`, `paid` |
| `sort_order` | `smallint` | |
| `is_active` | `boolean` | |

The rule itself (how a game is tested) stays in code in `research-engine`, keyed by `rule_kind`. The table holds what is configurable.

#### `player_similarity` · Phase 3

Which players are comparable to which, for the Similar Players module.

| Column | Type | Notes |
| --- | --- | --- |
| `player_id` | `bigint` FK → `player` | |
| `similar_player_id` | `bigint` FK → `player` | |
| `season_id` | `smallint` FK → `season` | |
| `score` | `numeric(5,4)` | 0 to 1 |
| `basis` | `jsonb` | What matched: position group, usage band, shot profile distance |
| `model_version` | `text` | |
| `computed_at` | `timestamptz` | |

PK (`player_id`, `similar_player_id`, `season_id`, `model_version`). Index (`player_id`, `score desc`).

The rows the module shows (date, comparable player, his line, his result) are **not** stored. They are a join: this player's comparables → their `player_game` rows against tonight's opponent → the `closing_line` for the same stat that night.

---

### 4.6 News

#### `availability_event` · Phase 2 for injuries on the game pages, Phase 5 for the News tab

Every injury and availability report, append-only.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` PK | |
| `league_id` | `smallint` FK → `league` | |
| `player_id` | `bigint` FK → `player` | |
| `team_id` | `integer` FK → `team` | |
| `fixture_id` | `bigint` FK → `fixture` NULL | The game the report is about, when it names one |
| `status` | `availability_enum` | `out`, `doubtful`, `questionable`, `probable`, `available` |
| `injury` | `text` NULL | "Left ankle surgery" |
| `note` | `text` NULL | The report's text |
| `impact_note` | `text` NULL | Who benefits, only when a source says so. Never written by the front-end. |
| `confidence` | `text` | `reported`, `confirmed` |
| `provider_id` | `smallint` FK → `provider` | |
| `source_url` | `text` NULL | |
| `supersedes_event_id` | `bigint` FK → `availability_event` NULL | For corrections |
| `reported_at` | `timestamptz` | |
| `created_at` | `timestamptz` | |

Index (`player_id`, `reported_at desc`), index (`fixture_id`), index (`league_id`, `reported_at desc`).

#### `player_availability_current` · Phase 2

The newest status per player, kept by the worker so pages do not scan the event history. `player_id` PK, `status`, `availability_event_id`, `fixture_id`, `updated_at`.

#### `weather_forecast` · Later

Outdoor sports only. Not needed for the NBA.

---

### 4.7 Users and slips

User tables hold personal data and are protected by row-level security: a user can read and write only their own rows.

#### `user_profile` · Phase 1

`id uuid` PK (the Supabase Auth user id), `display_name text` NULL, `created_at`, `deleted_at` NULL.

#### `user_preferences` · Phase 1

`user_id uuid` PK FK → `user_profile`, `timezone text`, `default_league_id smallint` FK, `odds_format text` (`american`, `decimal`), `updated_at`.

#### `user_sportsbook` · Phase 1

The books a user wants prices from. "Best price" is the best among these.

`user_id uuid` FK, `sportsbook_id smallint` FK, `sort_order smallint`. PK (`user_id`, `sportsbook_id`).

#### `entitlement` · Phase 4

`id bigint` PK, `user_id uuid` FK, `tier text` (`free`, `paid`), `source text` (`stripe`, `apple`, `promo`), `status text` (`active`, `past_due`, `cancelled`), `period_start`, `period_end timestamptz`, `external_ref text`. Index (`user_id`, `status`).

#### `slip` · Later (cross-device sync)

A research slip. At launch the slip lives only in the visitor's browser (see `src/features/slip/slipStore.ts`); the tech plan lists cross-device sync and named slips as later scope. These two tables are what that feature will use.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `user_id` | `uuid` FK → `user_profile` | |
| `name` | `text` NULL | NULL for the default slip |
| `is_default` | `boolean` | One per user |
| `created_at`, `updated_at` | `timestamptz` | |

Index (`user_id`).

#### `slip_leg` · Later

One saved pick.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `slip_id` | `uuid` FK → `slip`, cascade on delete | |
| `position` | `smallint` | Order on the slip |
| `market_id` | `bigint` FK → `market` | |
| `side` | `side_enum` | |
| `line` | `numeric(7,2)` | The exact line saved. It does not follow the market if the line moves. |
| `price_american` | `integer` NULL | Price when saved. NULL on a pick'em side |
| `sportsbook_id` | `smallint` FK → `sportsbook` NULL | Book that offered it |
| `research_state` | `jsonb` | Sample window, filters and threshold the user was looking at, so reopening restores them |
| `added_at` | `timestamptz` | |

UQ (`slip_id`, `market_id`, `side`, `line`): the same pick added from two screens is one leg. The front-end leg id (`prop:jayson-tatum:PTS:over:28.5`) encodes the same four things.

Titles, hit rates and current prices are not stored on the leg. They are computed when the slip is shown, with the saved price beside the current one.

#### `share_snapshot` · Phase 2

A read-only copy of a slip behind a short link.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `short_code` | `text` UQ | In the share URL |
| `user_id` | `uuid` FK → `user_profile` NULL | NULL when shared by a visitor who is not signed in |
| `payload` | `jsonb` | The legs exactly as they were: titles, lines, prices, books, hit rates and their timestamp |
| `created_at` | `timestamptz` | |
| `expires_at` | `timestamptz` NULL | |

Never updated after it is written.

---

### 4.8 AI and Pilot · Phase 4

Listed for completeness; none of the screens in this project read them yet. See section 6 of the tech plan.

- `projection`: `player_id`, `fixture_id`, `stat_code`, `value`, `provider_id`, `model_version`, `computed_at`.
- `ai_overview`: `fixture_id`, `body`, `sources jsonb`, `data_as_of`, `model`, `generated_at`, `is_current`.
- `conversation`, `message`: Ask Pilot history.
- `usage_counter`: `user_id`, `day`, `kind`, `count`. Redis is the live counter; this is the record.

---

## 5. Which screen reads which table

### By screen

| Screen | Route | Tables |
| --- | --- | --- |
| Games | `/nba/studio` | `fixture`, `team`, `team_standing`, `market`, `offer_current`, `sportsbook`, `user_sportsbook`; `player_availability_current` for each game's injury chips (through `getRealMatchupSources`). Its Stand Outs add the line records (`getRealGames`, `team_game`) and the rotation tables (`getRealPropMatchups`) |
| Matchup: header and odds | `/nba/studio/matchup` | `fixture`, `team`, `team_standing`, `venue`, `market`, `offer_current`, `team_game` (trend records, through `getRealGames`; standings before the matchup, with conference from `getStandingConferences`). The night strip lists that night from the `fixture` rows already loaded. The conference tables are counted from those same finals, with conference from `getStandingConferences`. Last five lists each club's five finals before the game from those same `fixture` rows, each with its win or loss, the opponent from `team`, the saved spread and whether they covered. The Win predictor ring reads the game's moneyline from `offer_current` with the vig taken out. Health counts each club's days off and games in the last eight days from the `fixture` finals already loaded for the season, and names the opponent on each played day. On the Odds card those eight dates stay folded under Recent form. Opened, Last 8 Days is one vertical list: a played day carries that final's score, and a day off is a gray bar. Last 5 Games lists only the last five finished games, with the win or loss. The overview at the top of Stand Outs has no table of its own: it is written from these figures, the moneyline with the vig taken out, that rest, and `player_availability_current` with each absence's averages from `player_game` |
| College Matchup: header and odds | `/cbb/studio/matchup` | The packed college season (`getRealGames`): markets, `openMarkets`, `lineFeed` `"odds"` when a line was saved, each side's AP rank before tip, Neutral when the saved flag is true, and each club's conference. Standings before the matchup count finals that tipped earlier, ranked inside that conference. A Neutral final stays in the record and out of Home and Road. Last five, rest, and the Win predictor read those same games. The overview quotes a win chance only when both moneyline prices exist. The side card's conference table is counted from those same finals before tip |
| College Matchup: research cards | same | Scoring share, Bench and Lineups read the two clubs' packed box files (`getCbbClubBoxes`). Lineups club figures are counted per H2H, L5, L10, L20 and season from finals and boxes before the final that named the five. National ranks for those figures come from the packed club-game totals (`getCbbClubTotals`); a missing packed file is worked out from the save. H2H has no rank. A blank figure stays unranked. Top 25 reads season finals before tip and the packed polls (`getCbbPolls`). Venue splits read season finals and the saved Neutral flag, including false. Game replay reads that final's packed tape (`getCbbGameTape`): halves, plays, and the box. A live tape that left the shot flag or the names blank fills those from the play type and that game's box. A club with no saved box is absent, not a zeroed roster. A scheduled game has no tape. Court, Players and Injuries stay off |
| College Team | `/cbb/studio/team` | The packed college season (`getRealGames`), records (`getClubRecords`), polls (`getCbbPolls`), and that club's packed box file (`getCbbClubBoxes`). Last five, Top 25 and venue splits use this season's decided finals, including the last game. Efficiency is counted from the boxes; a figure stays blank below three games. A club with no saved box still opens, and the box figures stay blank. Search reads the packed search file, whose player names come from those boxes |
| College Players | `/cbb/studio/players` | The packed college season (`getRealGames`), the two clubs' packed box files for the selected game (`getCbbClubBoxes`), and that night's packed props (`getCbbNightProps`). The roster is who played that final, or who has already played this season when the game has not finished. A player with no line keeps the log and last 5, last 10 and season averages. A player with a line draws the NBA chart from those box rows. A missed game is not in the log. A missing figure stays blank. Headshots stay initials. Grade stays null. A club with no saved box is absent, not a zeroed roster. NBA Players night files stay unread |
| College Leaders | `/cbb/studio/leaders` | That night's packed Leaders file (`getNightLeaders`). A row needs a posted line, at least 8 games, 20 minutes a game, a line of at least 1.5, an Over price that is not 0, and a decided sample. A night with no props is empty |
| Matchup: court, lineups, players | same | One `getRealMatchupSources` call: `lineup_version`, `lineup_slot`, `roster_membership`, `player`, `player_game`, `market`, `offer_current`, `prop_grade`, `player_availability_current`. Each source carries `lineupSource` from `lineup_version.source`. The samples are computed from `player_game` in the season on screen: the season, head to head, last 5, last 10 and last 20. While the injury report is shown (a scheduled game with a saved report), each NBA starter carries his status from `player_availability_current`, matched by player id, and Active when the report does not list him. A played game's starters carry no status |
| Matchup: scoring share | same | Each club's saved `player_game` boxes before this game's date, packed on the Matchup night file (`getClubShare`). Every player who logged minutes for that club is in the sample. L5, L10 and L20 are the club's last 5, 10 and 20 games. H2H is both clubs' meetings in either saved season. A missed game stays out, and a player with no minutes in the sample is absent, never a zero share. Last season fills only the last-season sample. The split is `sum(player_game.<stat>)` grouped by player, including `fg3m`. A box that did not record threes stays missing, never 0. A club with no played games, or H2H with no meetings, stays blank |
| Matchup: bench | same | `lineup_slot` starter flags from the actual lineup of each played game, joined to that game's `player_game` min and pts by player. Only the club's games before this game's date, in its season. A game counts once its five flagged starters all played; a player with no minutes is not in it. Gives the starters' share of minutes and starters against bench minutes and points per game, for the last 10 games (`?bench=l10`) and the season. No qualifying games says so, never zero |
| Matchup: Team comparison (Radar and Lines) | same | `team_rank_snapshot` for `l3`, `l5`, `l10`, `l20` and `season`, offense and defense, plus last season's `season` snapshot for '25-'26, through `getRealMatchupSources`. In the saved files this is `TeamProfile`: `season` always, and `l3`, `l5`, `l10`, `l20` and `prior` null when the club has fewer games than the window or last season is not saved |
| Matchup: injuries | same | `player_availability_current`, `availability_event`, `player`; each row's minutes and points per game and the leading scorer's points with and without him from `player_game` and `team_game` (a club's final he has no `player_game` row for counts as missed). Each club shows its three players with the most minutes per game; the rest fold under "Show more". Each entry carries the `playerId` the lineups use, null when the report names someone with no `player` record |
| Matchup: Game | same | A live or final NBA game reads that game's packed tape (`getNbaGameTape`) and turns it into the card with `nbaGameLive`. Starters are named only from an actual lineup (`lineup_version.source`). A tape that left the play names blank fills them from that lineup and the play text. A scheduled game has no Game section. Missing plays or spots stay missing |
| Players: board and games column | `/nba/studio/players` | The rotation tables for the night's games (`getRealSlate`, `getRealMatchupSources`). The page reads the night's file: finished board rows for every roster player, the games and the rosters without averages. Each packed row carries one view per stat in `BOARD_STATS` order: PTS, REB, AST, 3PM, RA, then PA, PR and PRA. An older row stops after five, and a featured stat past the fifth also keeps its own view. Each view goes on with an optional eighth value, the Under price (`underPrice`, from the same offer as the Over price), and a ninth, that offer's book code (`book`); null means none was posted. A view from an older publisher stops at seven. The server then fills the Under price and the book from the featured prop in the same file and from each player's file, matching line and Over price (`olderNightPrices.ts`). A view still without one shows the Over price alone. The publisher keeps `PUBLISH_BUILD` in its state, so raising it rebuilds every night at the updater's next hourly check outside live games, without a new `STUDIO_FILES_FORMAT`. Each row's optional `log` holds this season's played games from `player_game`, oldest first, one number a game: `((pts * 256 + reb) * 256 + ast) * 256 + fg3m`. The browser works out L5, L15, L20 and Season from it (`boardSample.ts`). A row from an older publisher has no `log`, and the board then offers L5 and L10 from the stored bars. League performers carry no `log`. A roster also holds each out, doubtful or questionable player from `player_availability_current` whom neither `lineup_slot` nor a prop lists, once his game has either (`realRoster.ts`). A scheduled game then lists every other player on that club's saved active roster (`real-rosters.json`). A live or final lists every player whose last appearance on or before that date was for that club, plus anyone with a box in that game. Today's roster is not used, so a later trade does not rewrite an old night. A missing roster file lists nobody extra. Such a player sits on the club that row names, in his research file and in search (`searchPlayers.ts`). A roster-only player with no games still gets a research file. The injury mark (`injury` on `BoardRow` and `BroadcastPropPlayer`) is not packed: the page works it out from the injury reports in the same file's rosters, by player id, for games not yet started (`readNightRows`, `injuryMark.ts`). The same reading gives the mark its place among players without lines: whether the official reason starts with "G League", and the entry's minutes. A packed row still carries `out`, now true for a player marked out, so an older site build reads it. This build ignores it. Research is one file per player, read when he is named, hovered or opened. A marked player with no `player_game` row for that club this season still gets one. The browser keeps six nights, each with its file's name, and a publish drops only the ones that changed; the tables do not change |
| Players: search | same | The night's board rows, then the league-wide `search` file (`getSearchIndex`). Its optional `appearances` (`SearchAppearances` in `lib/search/searchTarget.ts`) lists every game with a roster once as `[date, awayId, homeId, startsAt]`, and for each player id `[average minutes, positions in that list]`. Minutes are null before he has played. `searchAppearances.ts` builds it with the same roster rules as the night files, marked players and the rest of the club included. A file without it, from an older publisher, searches the night in view only |
| Players: header, prices and game log chart | same | The chart reads that player's file for the night (`getPlayerNightView`, then `getPlayerFiles` for the next player): `player`, `team`, `fixture`, `market`, `offer_current`, `stat_definition`, `player_game`, `participation`, `team_rank_snapshot` (as of each game date). A refresh swaps those numbers in place. A missing price or a missed game stays missing |
| Players: shot zones, shot types, play types, similar players | same | `player_shot_zone_split`, `player_shot_type_split`, `player_play_type_split`, `team_rank_snapshot`, `player_similarity`, `closing_line` |
| Leaders | `/nba/studio/leaders` | `player_game`, `team_game`, `market`, `offer_current`, `prop_grade`. Each row carries its season record and its last five and last ten results (`lastFive`, `lastTen`), from which the L5 and L10 samples (`?window`) are ranked and the Stand Outs worked out, with no further request |
| Map | `/nba/studio/map` | `fixture`, `team`, `team_standing`, `venue`, `market`, `offer_current` for every slate date (`getRealSlate`) |
| College Map | `/cbb/studio/map` | The packed college season (`getRealGames`): each game's clubs, Neutral when the saved flag is true, and the saved venue. Campus coordinates live in `lib/cbbPlaces.ts`, keyed by ESPN team id. A home game sits at the home campus. A saved neutral game sits at the venue city. A club or city with no coordinates stays on the list and draws no flight |
| Studio frame (rail, context bar, slip logos) | every Studio page | `fixture` and `team` for every slate date; `sportsbook` once for the book tiles (`getSportsbooks`); the last game and player in front are browser storage |
| Research slip | everywhere | Browser storage at launch; `slip`, `slip_leg`, `share_snapshot` later |

### By repository function

Every page gets its data through `src/data/repository.ts`. When the API exists, each function becomes one request.

| Function | Becomes | Main tables |
| --- | --- | --- |
| `getLeague` | league config | `league`, `season` |
| `getLeagues` | every league, for the league menu | `league`, `season` |
| `getRealSlateDates` | dates with games | `fixture` |
| `getNightCards` | one night of the Games board: lines, records and injury reports. College also carries each club's conference, the AP rank from the last poll published before tip, and Neutral when the saved flag is true | `fixture`, `team_standing`, `market`, `offer_current`, `player_availability_current` |
| `getPlayersSlate` | the night Players opens on for an address | `fixture` |
| `getSavedPlayerNights` | dates with a saved roster or prop | `fixture`, `lineup_version`, `market` |
| `getClubRecords` | wins and losses, for the date menu's order | `team_standing` |
| `getSearchIndex` | players the search can open, who has moved on each night, and the Players nights each one is listed on with his average minutes (`appearances`). College names come from the saved boxes | `player`, `roster_membership`, `market`, `lineup_slot`, `player_game` |
| `getShellSeason` | tip and both clubs for every saved game, for the rail and the slip | `fixture`, `team` |
| `getRealMatchupSources` | matchup bundle, read by Matchup and Players. Each source carries `lineupSource` from `lineup_version.source` | `lineup_version`, `lineup_slot`, `player_game`, `team_rank_snapshot`, `prop_grade` |
| `getRealGames` | game lines bundle | `market`, `offer_current`, `team_game` |
| `getCbbPolls` | saved AP weeks, for Top 25 opponent rank as of each earlier tip, and a college club's latest AP rank | ranking snapshot |
| `getCbbClubBoxes` | one club's saved box rows. Null when that club has no saved box. Matchup, the college Team page and college Players read one club at a time | `player_game` |
| `getCbbClubTotals` | every scored D-I club-game: scores, and rebounds, assists and threes when that club saved a box. Matchup Lineups ranks from this file | `game`, `player_game` |
| `getCbbNightProps` | that night's packed college player props. A night with none is an empty list | `market`, `offer_current` |
| `getCbbGameTape` | one final's halves and plays. Null for a scheduled game or a final with neither | `game`, `play` |
| `getNbaGameTape` | one NBA live or final game's saved plays. Null for a scheduled game, or a live or final game with none. Matchup Game reads the opened live or final game's tape | `game`, `play` |
| `getStandingConferences` | each club's conference, for Matchup standings | `team_standing` |
| `getSportsbooks` | the books with their names and colours, loaded once by the Studio layout for the book tiles | `sportsbook` |
| `getPlayerNightView` | a night's board and the named player's research | `player`, `player_game`, `participation`, `team_rank_snapshot`, the three split tables, `player_similarity`, `closing_line`, `market`, `offer_current` |
| `getNightBoard` | a night's board by its file name, for the browser | as above, finished rows only |
| `getPlayerFiles` | one player's research on a night, and the player across from him | as `getPlayerNightView` |
| `getNbaPulse` | the published NBA revision an open page compares against, when its prices and injuries were last confirmed, and the server's clock | `nba-read` `studio/revision.json`, then the manifest (`data_revision` is the extra signal) |
| `getStudioPulse` | the published revision for this league. College reads `cbb-read`; the NBA uses `getNbaPulse` | that league's `studio/revision.json` |
| `getNightVersions` | each night's current file name, so the browser keeps the nights that did not change | the manifest |
| `getLeaguePerformers` | the best last-10 hit rates in the league | `player_game`, `market` |
| `getBenchDepth` | both clubs' starters against bench before tip | `player_game` |
| `getClubShare` | both clubs' Scoring share from boxes before tip | `player_game` |
| `getRealTeamProfiles` | every club's averages and league ranks | `team_rank_snapshot` |
| `getTeamBoxLines` | points, rebounds and assists for each club in each saved game | `player_game` |
| `getNightLeaders` | one night's props that have a real sample, packed with each club named once (`PackedLeaderBoard`). College reads the packed `leaders/{date}` file | `player_game`, `team_game`, `market`, `offer_current` |
| `getMockupCast` | five players for the local mockups gallery, each the leading scorer of a different club, with that club's season totals | `player_game` |
| `getMockupNights` | every game on the night of the game Health uses, earliest tip first, away then home, with the score only for a final | `game` |
| `getMockupRest` | both clubs' full days off before the game Health uses, and which of the eight days before it each club played, counted from finals in the same season | `game` |
| `getMockupWin` | the saved moneyline for those five players, on the soonest of his games that has both prices, or the most recent when none is ahead | `offer_current` |
| `getMockupInjuries` | both clubs' saved injury reports for those five players, on the same game Health uses, with each row's minutes and points per game and how the club's leading scorer did without him (three games each side) | `player_availability_current`, `player_game`, `team_game` |
| `getMockupLineups` | both clubs' starters for those five players, on the same game Health uses, each with his samples, and whether the lineup is confirmed or expected | `lineup_version`, `lineup_slot`, `player_game` |
| `getMockupComparison` | both clubs' saved team profiles (averages and league ranks, offense and defense, for the last 3, last 5 and season) for those five players, on the same game Health uses | `team_rank_snapshot` |
| `getMockupLastFive` | both clubs' last five finished games before the matchup Health uses, each with its win or loss, the saved spread and whether they covered | `team_game`, `offer_current` |
| `getMockupStandings` | both clubs' saved conference rank, record, home, and road for those five players, on the same game Health uses, plus each club's whole conference (rank, W, L, PCT, GB, streak) worked out from the finals before that game | `team_standing`, `game` (finals) |
| `getMockupLive` | the saved play-by-play for those five players, on his club's most recent final, plus both clubs' starters and bench from the saved lineup when its source is the played one. Minutes, steals, blocks and the other team figures are counted from those plays and those starters | `play`, `lineup_version`, `lineup_slot` |
| `getMockupCbbCast` | five college players for the College mockups, each the leading scorer of a different saved club | `player_game` |
| `getMockupCbbRest` | the same rest figures for both college clubs, from the saved college schedule. Each club's AP rank is from the last poll published before tip | `game`, ranking snapshot |
| `getMockupCbbWin` | the saved college moneyline for those five players, on the same matchup rule Health uses | `offer_current` |
| `getMockupCbbLastFive` | both college clubs' last five finished games before that matchup. Each club's AP rank is from the last poll published before tip | `team_game`, `offer_current`, ranking snapshot |
| `getMockupCbbStandings` | both college clubs' conference place, record, home, and road. Each club's AP rank is from the last poll published before tip | `team_standing`, ranking snapshot |
| `getMockupCbbOdds` | the saved college spread, moneyline, and total, with the open and the latest when both saves exist. Each club's AP rank is from the last poll published before tip, and its record counts the saved finals from earlier nights | `offer_current`, ranking snapshot, `fixture` |
| `getMockupCbbLive` | the saved college play-by-play for each club's latest final, with halves and no court spots, plus both clubs' starters and bench from the saved college box scores where the starter flag is known. Minutes, steals, blocks and the other team figures are counted from those plays and those starters | `play`, `player_game` |
| `getMockupCbbBench` | starters against the bench for both clubs in that latest final. Each club's AP rank is from the last poll published before that final's tip | `player_game`, ranking snapshot |
| `getMockupCbbUsage` | both clubs in the next game Health uses, each player's saved season totals (points, rebounds, assists, threes made, shot attempts) for that club, and how many saved games they cover. Each club's AP rank is from the last poll published before tip | `player_game`, ranking snapshot |
| `getMockupCbbLineups` | both clubs' starters in that latest final, each with H2H, L5, L10, L20 and season averages from the saved box scores before that final, and each club's per-game points, points allowed, margin, rebounds, assists and threes from the saved finals and box scores before it. The gallery comparison stays on those season figures and carries no national rank | `game` (finals), `player_game` |
| `getMockupCbbTop25` | both clubs' AP rank, then the record against the Top 25, the record against unranked opponents, the best win and the overall record, from finals before tip. A final saved as 0–0 stays out. Each rank is from the last poll published before that tip | `team_game`, ranking snapshot |
| `getMockupCbbSplits` | home, road, and neutral records and points per game from the saved games; neutral only when the flag is true. A final saved as 0–0 stays out. Also carries his next game's saved neutral flag (null when not posted), which the college AI preview reads. Each club's AP rank is from the last poll published before tip | `team_game`, ranking snapshot |

The player bundle is the important one. It carries the whole game log with the opponent's ranks as of each date, so every filter, sample change and chart on the player page is calculated in the browser from one cached file, with no further requests.

---

## 6. Stored or computed

A number is stored only when it is a fact from a provider or is expensive to rebuild. Everything else is computed from stored facts, so two screens can never disagree.

| Value on screen | Stored or computed | From |
| --- | --- | --- |
| Box-score stats per game | Stored | `player_game`, `team_game` |
| Pts+Ast, Pts+Reb, Reb+Ast, Pts+Reb+Ast, Stl+Blk, fantasy scores, first-half points, double-double, triple-double | Computed in the browser | `player_game` columns and `stats` |
| Custom line on a stat nobody posted | Computed in the browser, kept in the URL | The last 10 games, or last season's |
| Hit rate, hits, sample size | Computed in the browser | Game log and the line |
| The sentence over a player chart ("7 of 10 games over 28.5 points · last 10 · average 29.4") | Computed in the browser | Game log and the line |
| Stat strip averages and their difference from the season | Computed in the browser | Game log |
| Filter results and "10/12 Gms" badges | Computed in the browser | Game log, `participation`, rank snapshots |
| L3, L5 and season averages in lineups and tables | Computed by the worker into the bundle | `player_game` |
| Opponent rank on each past game | Stored | `team_rank_snapshot`. For now `statDefense.ts` computes one rank per stat from earlier box scores and packs them into the player file |
| Team values and ranks (radar, stat bars) | Stored | `team_rank_snapshot` |
| Team record (9-3) | Stored, derived | `team_standing`, rebuilt from `team_game` |
| Against-the-spread and over/under records | Computed by the worker into the bundle | `team_game` result columns |
| Spread and total results per game | Stored | `team_game`, graded once against `closing_line` |
| Best price, the "best line" dot and Studio's Best tag | Computed in the browser | `offer_current` for the user's books |
| Consensus total | Computed | Most common primary line in `offer_current` |
| Price history | Stored | `offer_change` |
| Prop grade | Stored | `prop_grade` |
| Featured prop per player | Stored | `market.is_featured` |
| Shot zone and shot type splits | Stored, derived | Split tables, rebuilt from `shot_event` |
| "% of shots in soft zones" | Computed in the browser | Zone splits and opponent ranks |
| Play type splits | Stored | Provider feed |
| Similar-player list | Stored | `player_similarity` |
| Similar-player results and their summary | Computed by the worker into the bundle | `player_game`, `closing_line`. Each row keeps that player's id, so the list opens his page on that night |
| Leaders | Computed by the worker, cached in Redis | `player_game`, `team_game`, `offer_current` |
| Injury status now | Stored, derived | `player_availability_current` |
| Rest days | Stored | `team_game.rest_days` |
| Usage rate | Stored | `player_game.usg_pct` |
| Slip leg title, hit rate, current price | Computed | `market`, game log, `offer_current` |
| Slip leg saved line and price | Stored | `slip_leg` |

Rules the computed values follow (from the blueprint, tested in `research-engine`):

- Over means strictly greater than the line. A result equal to the line is a push and leaves both the hits and the sample.
- A game the player missed is not in the sample. It is never a zero. The chart still shows that night, with no bar, including a boxed team game that left him off the sheet.
- A game missing a field the stat needs, or in which he sat out the stat's period, is not in that stat's sample.
- If fewer games qualify than the window asks for, the smaller number is shown. Samples are never padded.
- With no qualifying games the hit rate is "no matching games", never 0%.

---

## 7. Build order: Phase 1 and later

| When | Tables | What they unlock |
| --- | --- | --- |
| **Phase 1, Foundation** | `league`, `season`, `venue`, `team`, `player`, `roster_membership`, `sportsbook`, `provider`, `provider_entity_map`, `stat_definition`, `fixture`, `team_game`, `player_game`, `participation`, `team_standing`, `rank_metric`, `team_rank_snapshot` (box-score metrics), `market`, `offer_current`, `offer_change`, `closing_line`, `user_profile`, `user_preferences`, `user_sportsbook` | Ingestion of three NBA seasons, the odds board, sign-in and preferences |
| **Phase 2, Games** | `lineup_version`, `lineup_slot`, `availability_event`, `player_availability_current`, `share_snapshot`, `ai_overview` | Games board, a game's Odds, Lineups, Injuries and Team comparison tabs, slip sharing |
| **Phase 3, Players** | `shot_event`, `player_shot_zone_split`, `player_shot_type_split`, `team_rank_snapshot` (zone and shot-type metrics), `filter_definition`, `player_similarity`, `prop_grade` | Player research page with every filter and module |
| **Phase 4, Pilot** | `projection`, `conversation`, `message`, `usage_counter`, `entitlement` | Pilot, Ask Pilot, subscriptions |
| **Phase 5, News** | `availability_event` gains corrections and the X stream; `weather_forecast` for later sports | News tab |
| **Later** | `player_play_type_split` and the tracking-based rank metrics; `slip`, `slip_leg`; Community tables | Play types, cross-device slips, Community |

Two things should start on the first day of Phase 1 even though their screens come later, because the data cannot be recovered afterwards:

1. **`offer_change` and `closing_line`.** Providers do not keep prop history. Every week not recorded is a week of closing lines that the Similar Players module and closing-line research will never have.
2. **`team_rank_snapshot` by date.** It can be rebuilt from `team_game`, but only if the rebuild job is written to compute ranks as of each date from the start.

---

## 8. How the saved files differ from this design

The saved files in `src/data/fixtures/nba/` and the college slice in `src/data/fixtures/cbb/` are shaped like the API responses, not like the tables. Known simplifications:

| In the saved files | In the real database |
| --- | --- |
| A game's id is `nyk-bos` | Fixture slugs include the date (`2026-11-13-nyk-bos`), because the same teams meet several times a season. `routes.studioMatchup()` in `src/lib/routes.ts` takes the slug as given, so nothing else changes. |
| Games, Matchup, Players, Leaders and the map read small files worked out from the saved schedule, box scores, lineups, active roster, team averages, pace, player props, shot zones and tracking in `src/data/fixtures/nba/`. A packed matchup source carries `lineupSource` from the saved lineup. The Matchup night file also carries each club's Scoring share from boxes before tip, beside bench depth. A packed live or final game also has one `game/{date}/{gameId}` tape in `nba-read/studio/`, read with `getNbaGameTape`. Matchup Game reads that tape on a live or final NBA game. An open live Matchup also reads `/api/nba/live/matchup`, which returns the night's scores and that same tape. The local mockups Game tab still reads `real-plays.json`. The committed seed is the play-by-play for each of the five clubs' latest finals. On the updater, `nbaDir()` holds a tape for every 2026-27 live game and every final. A live tape is replaced as new plays arrive. A live refresh starts at the last saved BallDontLie page, so only the new plays are asked for. After the game goes final the updater pulls once more and freezes the tape. A frozen final is not requested again. Live games fill first, then last night. Those tapes stay off the NBA snapshot, which has a 20 MB limit. The College mockups read `src/data/fixtures/cbb/`: `clubs.json`, `teams.json`, `games.json` (the five gallery clubs and each opponent's schedule, with scores, halves, the neutral flag, and the ESPN venue), `player-games.json` (box-score rows with minutes, points, rebounds, assists, threes made, field goals made and attempted, and the starter flag, for every game of the five gallery clubs and every final of each club's next opponent), `standings.json`, `polls.json`, `odds.json`, `opening-odds.json`, `props.json`, and `plays.json`. The seed props are marked as seed prices for Jeremy Fears Jr. on 22 Dec 2026, not a live pull. A missing `props.json` reads as `[]`. The live save on Railway holds the full D-I season in the same file names, plus `team-ids.json`, `game-ids.json` and `player-ids.json`. `scripts/pull-cbb.mts` writes that live save. `scripts/pull-cbb-props.mts` writes `props.json` from the Odds API, one row per game id. A refresh of yesterday, today and tomorrow replaces a saved game when the date feed returns that id again, including a late tip from the previous Eastern night. A score is null unless the game is live or final. Each club's record going into a game counts its finals in `games.json` from earlier nights, as the NBA schedule does. An Odds API line wins; otherwise the saved BallDontLie opening line (FanDuel, then DraftKings, then BetMGM, then the first other book with a spread, moneyline and total); otherwise markets are null. The opening markets stay on the game as `openMarkets` when that BallDontLie line was saved, so Matchup can show the open under the latest price. The injury file is the current list, shown on a game that has not started. The active roster is `real-rosters.json`, one row per player as `{ playerId, name, team, position }`. An older snapshot with no `rosters` reads as `[]`. The odds row names the ruled-out player with the most minutes per game and counts the rest. The injuries list and a stand-out show the report's short reason, not the write-up. Headshot keys are the NBA.com person ids in `real-headshots.json`. A player with no match stays null. Grades, projected minutes, play types and shot types stay null | `fixture`, `player_game`, `lineup_version`, `lineup_slot`, `team_season_average`, `shot_zone` and `player_availability_current` from the provider. Prices come from `offer` |
| A saved box score row may carry `stl`, `blk`, `q1` and `q2`. The game log in a player file carries `stl`, `blk`, `tov`, `q1p`, `q1r`, `q1a` and `h1p` when known. A packed board row carries a second log (`more`), tonight's ranks (`def`) and only the posted lines of the newer stats (`lines`), whose views are computed on read | `player_game` columns and `stats` |
| A saved prop's `under` is null when only one side is offered. A pick'em price is 0. `milestone: true` marks a milestone and `feed: "odds"` an Odds API prop. The committed files hold no Odds API NBA props, and the live updater does not buy them, so turnovers, free throws attempted and both fantasy scores chart on a custom line | One row per offered side, a NULL price, and `market.line_feed` |
| One rank per team per metric for the whole season | A snapshot per date (`team_rank_snapshot`). The game-log field `oppRanks` already has the right shape: ranks "as they stood on the day of the game". On the saved log, `dvp` is points allowed to guards, forwards, or centers from box scores before that game. The other keys stay empty. `def` packs the rank against every other stat, one character each. `ranks` packs DefRtg, Pace, Pull Up, 3PT attempts allowed, FT attempts allowed, Above the Break, Mid Range, Paint non-RA and Restricted Area, one character each. `rankWindows` packs the same three fields for L5, L10 and L15. All stays on `dvp`, `def` and `ranks`. A windowed rank needs that many earlier games, and a date with fewer than 15 ranked teams stays unranked. A schedule row carries `postseason` when the games feed said so. Advanced rows keep `defRating`. Shot zones save restricted area as `ra` and the rest of the paint as `paint`. `real-tracking.json` holds drives, time of possession, and pull-up makes and attempts, one row per player and game. An older save with no tracking file reads as `[]`. `real-play-type-defense.json` holds one row per season, club and play type as `{ season, team, playType, poss, points, asOf }`; a missing file reads as `[]`. `playRanks` packs the eight play-type ranks for the opponent's whole regular season, one character each, apart from `ranks` so a ranking window never changes them. `playRanksAsOf` is the day they were read. |
| Each price is a single quote with a book code. A player prop's is from the first book in a fixed order (`PROP_BOOK_ORDER`), and a saved prop without `book` is FanDuel's. Every book's props stay on the updater in `prop-books/{date}.json` | Every book's quote is stored; the best among the user's books is chosen in the browser |
| Trend records are generated per team | Counted from `team_game` result columns |
| Team schedules are generated per player and are not consistent between two teams | One `fixture` row is shared by both teams |
| Prop grades come from a seeded formula | A published grading model writes `prop_grade` |
| Play types, similar players and injury impact notes are written by hand or generated | Provider feeds and worker jobs, or "Unavailable" |
| Image keys are NBA.com ids | Keys into licensed image storage. Only `src/components/media/imageUrls.ts` changes. |
| The slip is saved in the browser under `pickpilot.slip` | Stays in the browser at launch; `slip` and `slip_leg` when sync is built |
| The NBA and college basketball exist, and `LeagueId` is `"nba"` or `"cbb"`. College Studio opens from the saved college nights, records and search names. The college season file carries each club's conference (from the club, or from its saved standing when the club left it blank), each game side's AP rank before tip, Neutral when the saved flag is true, the saved venue (name, city and state), the saved line or none, and `lineFeed` `"odds"` when that line exists | One row per league; every table is keyed by league directly or through a parent. NBA is league 1. College is league 2, season 12026 |

---

## 9. Open decisions

These affect the schema and should be settled before the Phase 1 migration is written.

1. **Primary line policy.** When books disagree on a player's line, which line is "the" line on a card: the most common, or the user's first book? This decides how `offer_current.is_primary` and the consensus are computed. For now NBA player props take an over/under before a milestone, then the first book in a fixed order, FanDuel then DraftKings (`PROP_BOOK_ORDER` in `src/lib/research/propBooks.ts`).
2. **Grade formula.** `prop_grade` needs a written, published method. Until it exists, grades should not be shown.
3. **How far back history goes.** Three seasons of `player_game` are saved: 2026-27 on the slate, and 2025-26 and 2024-25 as a player's chart history. Matchup and Team still read 2025-26 as last season. More seasons mostly cost storage in `shot_event` and `team_rank_snapshot`.
4. **Shot type source.** Whether BallDontLie play-by-play labels pull-up and catch-and-shoot attempts has to be checked in the Phase 0 coverage review. If it does not, the Shot Types module and two filters depend on a tracking feed, like Play Types.
5. **Similarity method.** What makes two players comparable (position group, usage, shot profile) needs to be defined and versioned in `player_similarity.model_version`.
6. **Images.** The NBA.com headshots and logos used during development are not licensed for a public product. A licensed source has to be chosen before launch.
7. **What visitors without an account can see.** Decides whether `filter_definition.min_tier` and `entitlement` checks apply to the player page at launch.
