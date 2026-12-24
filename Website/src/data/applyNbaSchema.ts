import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { readDatabaseUrls } from "./supabaseEnv";

async function connectNbaDatabase(): Promise<postgres.Sql> {
  const urls = readDatabaseUrls();
  if (urls.length === 0) throw new Error("SUPABASE_DB_PASSWORD or SUPABASE_DB_URL is missing.");
  let last: unknown;
  for (const url of urls) {
    const sql = postgres(url, { max: 1, ssl: "require", connect_timeout: 8 });
    try {
      await sql`select 1`;
      return sql;
    } catch (error) {
      last = error;
      await sql.end({ timeout: 1 });
    }
  }
  throw last instanceof Error ? last : new Error("Could not reach the NBA database.");
}

/** Apply every NBA migration, in name order, on the first database URL that accepts a connection. */
export async function applyNbaSchema(): Promise<void> {
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), "../../../supabase/migrations");
  const files = readdirSync(dir).filter((name) => name.endsWith(".sql")).sort();
  const sql = await connectNbaDatabase();
  try {
    for (const name of files) await sql.unsafe(readFileSync(resolve(dir, name), "utf8"));
  } finally {
    await sql.end();
  }
}

/** Run a query against the first database URL that accepts a connection. */
export async function withNbaDatabase<T>(run: (sql: postgres.Sql) => Promise<T>): Promise<T> {
  const sql = await connectNbaDatabase();
  try {
    return await run(sql);
  } finally {
    await sql.end();
  }
}
