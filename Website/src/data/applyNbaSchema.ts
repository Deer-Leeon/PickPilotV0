import { readFileSync } from "node:fs";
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

/** Apply the NBA migration on the first database URL that accepts a connection. */
export async function applyNbaSchema(): Promise<void> {
  const sqlText = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../../../supabase/migrations/0001_nba.sql"), "utf8");
  const sql = await connectNbaDatabase();
  try {
    await sql.unsafe(sqlText);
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
