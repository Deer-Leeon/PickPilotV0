-- PickPilot NBA tables the Studio pages read.
-- Public URLs keep the current slugs: team bos, game nyk-bos, player jayson-tatum.
-- BallDontLie ids live in provider_entity_map.

create table if not exists league (
  id smallint primary key,
  slug text not null unique,
  name text not null,
  sport text not null,
  team_count smallint not null,
  timezone text not null,
  is_active boolean not null default true,
  sort_order smallint not null default 1
);

create table if not exists season (
  id smallint primary key,
  league_id smallint not null references league (id),
  label text not null,
  short_label text not null,
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  unique (league_id, label)
);

create table if not exists venue (
  id integer generated always as identity primary key,
  name text not null,
  city text not null,
  region text,
  country text not null default 'USA',
  timezone text not null default 'America/New_York',
  roof text not null default 'indoor'
);

create table if not exists team (
  id integer generated always as identity primary key,
  league_id smallint not null references league (id),
  slug text not null,
  abbr text not null,
  city text not null,
  nickname text not null,
  full_name text not null,
  conference text,
  division text,
  primary_color text not null,
  logo_key text,
  venue_id integer references venue (id),
  is_active boolean not null default true,
  unique (league_id, slug),
  unique (league_id, abbr)
);

create table if not exists player (
  id bigint generated always as identity primary key,
  league_id smallint not null references league (id),
  slug text not null,
  first_name text not null,
  last_name text not null,
  full_name text not null,
  suffix text,
  position text not null,
  matchup_position text not null,
  position_group text not null,
  height_cm smallint,
  weight_kg smallint,
  birth_date date,
  headshot_key text,
  current_team_id integer references team (id),
  is_active boolean not null default true,
  unique (league_id, slug)
);

create table if not exists roster_membership (
  id bigint generated always as identity primary key,
  player_id bigint not null references player (id),
  team_id integer not null references team (id),
  season_id smallint not null references season (id),
  starts_on date not null,
  ends_on date,
  jersey_number text,
  depth_role text not null default 'bench',
  depth_order smallint not null default 0
);

create table if not exists sportsbook (
  id smallint primary key,
  code text not null unique,
  name text not null,
  logo_key text,
  brand_color text not null,
  brand_on_color text not null,
  deep_link_template text,
  is_default boolean not null default true,
  is_active boolean not null default true,
  sort_order smallint not null
);

create table if not exists provider (
  id smallint primary key,
  code text not null unique,
  name text not null
);

create table if not exists provider_entity_map (
  provider_id smallint not null references provider (id),
  entity_type text not null,
  provider_key text not null,
  entity_id bigint not null,
  confidence text not null default 'exact',
  created_at timestamptz not null default now(),
  primary key (provider_id, entity_type, provider_key)
);

create table if not exists stat_definition (
  league_id smallint not null references league (id),
  code text not null,
  label text not null,
  short_label text not null,
  kind text not null,
  components text[] not null default '{}',
  sort_order smallint not null,
  is_active boolean not null default true,
  primary key (league_id, code)
);

create table if not exists fixture (
  id bigint generated always as identity primary key,
  league_id smallint not null references league (id),
  season_id smallint not null references season (id),
  slug text not null,
  season_phase text not null default 'regular',
  slate_date date not null,
  starts_at timestamptz not null,
  status text not null,
  away_team_id integer not null references team (id),
  home_team_id integer not null references team (id),
  venue_id integer references venue (id),
  is_neutral_site boolean not null default false,
  network text,
  away_score smallint,
  home_score smallint,
  period smallint,
  source_updated_at timestamptz not null default now(),
  unique (league_id, season_id, slate_date, slug)
);

create index if not exists fixture_slate_idx on fixture (league_id, slate_date);

create table if not exists team_game (
  fixture_id bigint not null references fixture (id),
  team_id integer not null references team (id),
  opponent_team_id integer not null references team (id),
  game_date date not null,
  is_home boolean not null,
  rest_days smallint,
  won boolean,
  pts smallint,
  pts_allowed smallint,
  fgm smallint,
  fga smallint,
  fg3m smallint,
  fg3a smallint,
  ftm smallint,
  fta smallint,
  ast smallint,
  tov smallint,
  stats jsonb not null default '{}',
  primary key (fixture_id, team_id)
);

create table if not exists player_game (
  fixture_id bigint not null references fixture (id),
  player_id bigint not null references player (id),
  team_id integer not null references team (id),
  opponent_team_id integer not null references team (id),
  game_date date not null,
  is_home boolean not null,
  started boolean,
  min numeric(4,1),
  pts smallint not null,
  reb smallint not null,
  ast smallint not null,
  fgm smallint,
  fga smallint,
  fg3m smallint,
  fg3a smallint,
  ftm smallint,
  fta smallint,
  tov smallint,
  pf smallint,
  usg_pct numeric(5,2),
  stats jsonb not null default '{}',
  primary key (fixture_id, player_id)
);

create index if not exists player_game_player_idx on player_game (player_id, game_date desc);

create table if not exists participation (
  fixture_id bigint not null references fixture (id),
  player_id bigint not null references player (id),
  team_id integer not null references team (id),
  status text not null,
  reason text,
  primary key (fixture_id, player_id)
);

create table if not exists lineup_version (
  id bigint generated always as identity primary key,
  fixture_id bigint not null references fixture (id),
  team_id integer not null references team (id),
  version smallint not null,
  status text not null,
  source text not null,
  reported_at timestamptz not null default now(),
  is_current boolean not null default true,
  unique (fixture_id, team_id, version)
);

create table if not exists lineup_slot (
  lineup_version_id bigint not null references lineup_version (id) on delete cascade,
  slot smallint not null,
  position text not null,
  player_id bigint not null references player (id),
  starter boolean not null,
  primary key (lineup_version_id, slot)
);

create table if not exists rank_metric (
  code text primary key,
  league_id smallint not null references league (id),
  label text not null,
  side text not null,
  dimension text not null,
  by_position boolean not null default false,
  source text not null,
  unit text not null
);

create table if not exists team_rank_snapshot (
  season_id smallint not null references season (id),
  as_of_date date not null,
  "window" text not null,
  team_id integer not null references team (id),
  metric_code text not null references rank_metric (code),
  position text not null,
  value numeric(8,3) not null,
  rank smallint not null,
  games smallint not null,
  primary key (season_id, as_of_date, "window", team_id, metric_code, position)
);

create table if not exists team_standing (
  team_id integer not null references team (id),
  season_id smallint not null references season (id),
  conference text,
  conference_rank smallint,
  wins smallint,
  losses smallint,
  home_wins smallint,
  home_losses smallint,
  away_wins smallint,
  away_losses smallint,
  streak smallint,
  through_fixture_id bigint references fixture (id),
  primary key (team_id, season_id)
);

create table if not exists team_season_average (
  season_id smallint not null references season (id),
  team_id integer not null references team (id),
  category text not null,
  type text not null,
  stats jsonb not null,
  primary key (season_id, team_id, category, type)
);

create table if not exists player_advanced (
  fixture_id bigint not null references fixture (id),
  player_id bigint not null references player (id),
  team_id integer not null references team (id),
  game_date date not null,
  pace numeric(8,2),
  usage numeric(5,2),
  primary key (fixture_id, player_id)
);

create table if not exists market (
  id bigint generated always as identity primary key,
  fixture_id bigint not null references fixture (id),
  market_type text not null,
  period text not null default 'game',
  team_id integer references team (id),
  player_id bigint references player (id),
  stat_code text,
  line_feed text not null,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists market_fixture_idx on market (fixture_id);
create unique index if not exists market_game_uq on market (fixture_id, market_type, line_feed) where market_type <> 'player_prop';
create unique index if not exists market_prop_uq on market (fixture_id, player_id, stat_code, line_feed) where market_type = 'player_prop';

create table if not exists offer_current (
  market_id bigint not null references market (id) on delete cascade,
  sportsbook_id smallint not null references sportsbook (id),
  side text not null,
  line numeric(6,1) not null default 0,
  price_american integer not null,
  is_primary boolean not null default true,
  is_suspended boolean not null default false,
  quoted_at timestamptz not null default now(),
  primary key (market_id, sportsbook_id, side, line)
);

create table if not exists offer_change (
  id bigint generated always as identity primary key,
  market_id bigint not null references market (id),
  sportsbook_id smallint not null references sportsbook (id),
  side text not null,
  line numeric(6,1) not null,
  price_american integer not null,
  changed_at timestamptz not null default now()
);

create table if not exists closing_line (
  market_id bigint not null references market (id),
  sportsbook_id smallint references sportsbook (id),
  side text not null,
  line numeric(6,1) not null,
  price_american integer not null,
  captured_at timestamptz not null default now(),
  unique (market_id, sportsbook_id, side)
);

create table if not exists availability_event (
  id bigint generated always as identity primary key,
  league_id smallint not null references league (id),
  player_id bigint not null references player (id),
  team_id integer not null references team (id),
  fixture_id bigint references fixture (id),
  status text not null,
  injury text,
  note text,
  confidence text not null default 'reported',
  provider_id smallint not null references provider (id),
  reported_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists player_availability_current (
  player_id bigint primary key references player (id),
  status text not null,
  availability_event_id bigint references availability_event (id),
  fixture_id bigint references fixture (id),
  updated_at timestamptz not null default now()
);

create table if not exists player_shot_zone (
  fixture_id bigint not null references fixture (id),
  player_id bigint not null references player (id),
  team_id integer not null references team (id),
  game_date date not null,
  zone text not null,
  fgm smallint not null,
  fga smallint not null,
  primary key (fixture_id, player_id, zone)
);

create table if not exists player_shot_zone_split (
  player_id bigint not null references player (id),
  season_id smallint not null references season (id),
  scope text not null,
  zone text not null,
  fga smallint not null,
  fgm smallint not null,
  share_pct numeric(5,2),
  through_fixture_id bigint references fixture (id),
  primary key (player_id, season_id, scope, zone)
);

alter table player_advanced alter column pace type numeric(8,2);

create table if not exists data_revision (
  id smallint primary key default 1 check (id = 1),
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

insert into data_revision (id, revision) values (1, 1)
on conflict (id) do nothing;

alter table data_revision replica identity full;

do $$
declare
  t text;
begin
  foreach t in array array[
    'league','season','venue','team','player','roster_membership','sportsbook','provider',
    'provider_entity_map','stat_definition','fixture','team_game','player_game','participation',
    'lineup_version','lineup_slot','rank_metric','team_rank_snapshot','team_standing',
    'team_season_average','player_advanced','market','offer_current','offer_change','closing_line',
    'availability_event','player_availability_current','player_shot_zone','player_shot_zone_split',
    'data_revision'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', t || '_read', t);
    execute format('create policy %I on %I for select to anon, authenticated using (true)', t || '_read', t);
  end loop;
end $$;

do $$
begin
  alter publication supabase_realtime add table data_revision;
exception
  when duplicate_object then null;
end $$;

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
