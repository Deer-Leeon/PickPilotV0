-- College basketball shares the NBA tables. Abbreviations repeat across D-I,
-- so a college team is unique by slug (the ESPN id). A missing neutral flag
-- stays null. Halves stay on the JSON save; the tables keep the posted flag.

alter table team drop constraint if exists team_league_id_abbr_key;
create unique index if not exists team_nba_abbr_uq on team (league_id, abbr) where league_id = 1;

alter table fixture alter column is_neutral_site drop not null;
alter table fixture add column if not exists away_halves jsonb;
alter table fixture add column if not exists home_halves jsonb;
