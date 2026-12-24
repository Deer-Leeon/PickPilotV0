-- One row. The updater that publishes renews it. Another copy cannot publish while it is fresh.
create table if not exists updater_lock (
  id smallint primary key default 1 check (id = 1),
  holder text not null,
  renewed_at timestamptz not null default now()
);

alter table updater_lock enable row level security;

-- The service role writes it. No policy, so the anon key cannot read or change it.
grant select, insert, update on table updater_lock to service_role;
