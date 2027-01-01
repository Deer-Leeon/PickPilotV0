-- Underdog posts fantasy lines such as 35.15, and pick'em sites post a line
-- with no price. Every migration runs again on each apply, so a column that
-- is already wide is left alone.

do $$
declare
  name text;
begin
  foreach name in array array['offer_current', 'offer_change', 'closing_line'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = current_schema() and table_name = name and column_name = 'line' and numeric_scale < 2
    ) then
      execute format('alter table %I alter column line type numeric(7,2)', name);
    end if;
    execute format('alter table %I alter column price_american drop not null', name);
  end loop;
end $$;
