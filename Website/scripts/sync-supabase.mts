/**
 * Upsert the current NBA JSON into the Supabase tables.
 * keep-current publishes the read snapshot first, so this pass does not bump
 * the revision unless it is asked to.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/sync-supabase.mts
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/sync-supabase.mts --bump
 */
import { applyNbaSchema } from "../src/data/applyNbaSchema.ts";
import { readSavedNbaFromFiles } from "../src/data/savedNba.ts";
import { syncSavedNba } from "../src/data/syncNba.ts";
import { supabaseWriter } from "../src/data/supabaseClient.ts";
import { readDatabaseUrl, readSupabaseEnv } from "../src/data/supabaseEnv.ts";

if (!readSupabaseEnv()) process.exit(0);
const client = supabaseWriter();
if (!client) process.exit(0);
if (readDatabaseUrl()) {
  const fixtures = await client.from("fixture").select("id").limit(1);
  if (fixtures.error) await applyNbaSchema();
}
const bump = process.argv.includes("--bump");
const result = await syncSavedNba(client, readSavedNbaFromFiles(), { bump });
if (result.seeded) console.log(`Seeded Supabase, revision ${result.revision}`);
else console.log(bump ? `Synced Supabase, revision ${result.revision}` : `Synced Supabase tables, revision ${result.revision}`);
