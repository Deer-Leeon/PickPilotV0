import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseEnv } from "./supabaseEnv";

let writer: SupabaseClient | null = null;
let reader: SupabaseClient | null = null;

/** Service-role client for seeds, keep-current, and server reads. */
export function supabaseWriter(): SupabaseClient | null {
  const env = readSupabaseEnv();
  if (!env) return null;
  writer ??= createClient(env.url, env.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return writer;
}

/** Server read client. Uses the service role so a missing RLS grant cannot blank the site. */
export function supabaseReader(): SupabaseClient | null {
  const env = readSupabaseEnv();
  if (!env) return null;
  reader ??= createClient(env.url, env.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return reader;
}

export async function readDataRevision(client: SupabaseClient): Promise<number> {
  const { data, error } = await client.from("data_revision").select("revision").eq("id", 1).maybeSingle();
  if (error) throw error;
  return typeof data?.revision === "number" ? data.revision : 1;
}

export async function bumpDataRevision(client: SupabaseClient): Promise<number> {
  const current = await readDataRevision(client);
  return setDataRevision(client, current + 1);
}

/** Write the revision the open pages subscribe to. */
export async function setDataRevision(client: SupabaseClient, revision: number): Promise<number> {
  const { error } = await client.from("data_revision").update({ revision, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) throw error;
  return revision;
}

const PAGE = 1000;
const PAGE_CONCURRENCY = 8;

async function readPage<T>(client: SupabaseClient, table: string, columns: string, from: number, eq?: readonly [string, string | number]): Promise<T[]> {
  let query = client.from(table).select(columns);
  if (eq) query = query.eq(eq[0], eq[1]);
  const { data, error } = await query.range(from, from + PAGE - 1);
  if (error) throw error;
  return (data ?? []) as T[];
}

/** Every row of a table, in pages of 1000. Known counts are fetched several pages at a time. */
export async function readAllRows<T>(client: SupabaseClient, table: string, columns = "*", eq?: readonly [string, string | number]): Promise<T[]> {
  let countedQuery = client.from(table).select(columns, { count: "exact", head: true });
  if (eq) countedQuery = countedQuery.eq(eq[0], eq[1]);
  const counted = await countedQuery;
  if (counted.error || counted.count === null) {
    const rows: T[] = [];
    for (let from = 0; ; from += PAGE) {
      const page = await readPage<T>(client, table, columns, from, eq);
      rows.push(...page);
      if (page.length < PAGE) break;
    }
    return rows;
  }
  const pages = Math.ceil(counted.count / PAGE);
  const rows: T[] = [];
  for (let start = 0; start < pages; start += PAGE_CONCURRENCY) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(PAGE_CONCURRENCY, pages - start) }, (_, index) =>
        readPage<T>(client, table, columns, (start + index) * PAGE, eq),
      ),
    );
    for (const page of batch) rows.push(...page);
  }
  return rows;
}

/** Values per request, so the address stays short. */
const IN_CHUNK = 100;

/** The rows whose `column` is one of these values. Sorted by every column read, so a row never falls between two pages. */
export async function readRowsIn<T>(client: SupabaseClient, table: string, columns: string, column: string, values: readonly (number | string)[], eq?: readonly [string, string | number]): Promise<T[]> {
  const rows: T[] = [];
  const order = [column, ...columns.split(",").filter((name) => name !== column)];
  for (let index = 0; index < values.length; index += IN_CHUNK) {
    const chunk = values.slice(index, index + IN_CHUNK);
    for (let from = 0; ; from += PAGE) {
      let query = client.from(table).select(columns).in(column, chunk);
      if (eq) query = query.eq(eq[0], eq[1]);
      for (const name of order) query.order(name);
      const { data, error } = await query.range(from, from + PAGE - 1);
      if (error) throw error;
      const page = (data ?? []) as T[];
      rows.push(...page);
      if (page.length < PAGE) break;
    }
  }
  return rows;
}
