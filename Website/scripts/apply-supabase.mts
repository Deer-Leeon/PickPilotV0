/**
 * Apply the NBA schema to the Supabase project.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/apply-supabase.mts
 */
import { applyNbaSchema } from "../src/data/applyNbaSchema.ts";

await applyNbaSchema();
console.log("Applied supabase/migrations/0001_nba.sql");
