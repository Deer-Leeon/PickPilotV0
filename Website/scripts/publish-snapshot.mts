/**
 * Publish the NBA read snapshot, then bump data_revision so an open page refreshes.
 * The table upsert can follow; the site reads this snapshot.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-snapshot.mts
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-snapshot.mts --keep-revision
 */
import { writeNbaSnapshot } from "../src/data/nbaSnapshot.ts";
import { readSavedNbaFromFiles } from "../src/data/savedNba.ts";
import { readDataRevision, setDataRevision, supabaseWriter } from "../src/data/supabaseClient.ts";
import { readSupabaseEnv } from "../src/data/supabaseEnv.ts";

if (!readSupabaseEnv()) process.exit(0);
const client = supabaseWriter();
if (!client) process.exit(0);

const keepRevision = process.argv.includes("--keep-revision");
const current = await readDataRevision(client);
const revision = keepRevision ? current : current + 1;
const saved = { ...readSavedNbaFromFiles(), revision };
await writeNbaSnapshot(client, saved);
if (!keepRevision) await setDataRevision(client, revision);
console.log(`Published NBA snapshot, revision ${revision}`);
