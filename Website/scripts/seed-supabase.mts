/**
 * Load the saved NBA JSON into Supabase and check the row counts.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/seed-supabase.mts
 */
import { applyNbaSchema, withNbaDatabase } from "../src/data/applyNbaSchema.ts";
import { writeNbaSnapshot } from "../src/data/nbaSnapshot.ts";
import { readSavedNbaFromFiles } from "../src/data/savedNba.ts";
import { seedNbaDatabase } from "../src/data/publishNba.ts";
import { supabaseWriter } from "../src/data/supabaseClient.ts";
import { readDatabaseUrl, readSupabaseEnv } from "../src/data/supabaseEnv.ts";

const env = readSupabaseEnv();
const client = supabaseWriter();
if (!env || !client || !readDatabaseUrl()) {
  console.error("SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_DB_PASSWORD are required.");
  process.exit(1);
}

await applyNbaSchema();
const saved = readSavedNbaFromFiles();
const result = await seedNbaDatabase(client, saved);
await writeNbaSnapshot(client, { ...saved, revision: result.revision });
const counts = await withNbaDatabase(async (sql) => {
  const [row] = await sql<{
    fixtures: number;
    player_games: number;
    props: number;
    injuries: number;
    bytes: number;
  }[]>`
    select
      (select count(*)::int from fixture where league_id = 1) as fixtures,
      (select count(*)::int from player_game where fixture_id in (select id from fixture where league_id = 1)) as player_games,
      (select count(*)::int from market where market_type = 'player_prop' and fixture_id in (select id from fixture where league_id = 1)) as props,
      (select count(*)::int from player_availability_current where player_id in (select id from player where league_id = 1)) as injuries,
      pg_database_size(current_database())::bigint as bytes
  `;
  return row;
});
console.log(`revision ${result.revision}`);
console.log(`fixtures ${counts?.fixtures} / ${saved.schedule.length}`);
console.log(`player_game ${counts?.player_games} / ${saved.logs.length}`);
console.log(`props ${counts?.props} / ${saved.props.length}`);
console.log(`injuries ${counts?.injuries} / ${saved.injuries.entries.length}`);
console.log(`database ${(Number(counts?.bytes ?? 0) / (1024 * 1024)).toFixed(1)} MB`);
const mismatch =
  counts?.fixtures !== saved.schedule.length ||
  counts?.player_games !== saved.logs.length ||
  counts?.props !== saved.props.length ||
  counts?.injuries !== saved.injuries.entries.length;
if (mismatch) process.exit(1);
