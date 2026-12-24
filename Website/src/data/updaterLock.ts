import type { SupabaseClient } from "@supabase/supabase-js";

/** A holder that has not renewed for this long no longer owns the lock. */
export const LOCK_STALE_MS = 3 * 60_000;

export interface LockRow {
  holder: string;
  renewed_at: string;
}

/** True when this holder may take or keep the lock. */
export function lockOpen(row: LockRow | null, holder: string, now: number): boolean {
  if (!row || row.holder === holder) return true;
  const renewed = Date.parse(row.renewed_at);
  return !Number.isFinite(renewed) || now - renewed >= LOCK_STALE_MS;
}

async function readLock(client: SupabaseClient): Promise<LockRow | null> {
  const { data, error } = await client.from("updater_lock").select("holder,renewed_at").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  return data as LockRow | null;
}

/**
 * Take the lock, or renew it when this holder already has it. False means
 * another updater renewed it recently, so this one must not publish.
 */
export async function holdUpdaterLock(client: SupabaseClient, holder: string, now = Date.now()): Promise<boolean> {
  const row = await readLock(client);
  if (!lockOpen(row, holder, now)) return false;
  const renewed = new Date(now).toISOString();
  if (!row) {
    const inserted = await client.from("updater_lock").insert({ id: 1, holder, renewed_at: renewed });
    if (inserted.error) return false;
    return true;
  }
  const updated = await client.from("updater_lock").update({ holder, renewed_at: renewed }).eq("id", 1).eq("holder", row.holder).eq("renewed_at", row.renewed_at);
  if (updated.error) throw new Error(updated.error.message);
  const again = await readLock(client);
  return again?.holder === holder;
}

/** Let the lock go stale, so a restart of this same updater can take it at once. */
export async function releaseUpdaterLock(client: SupabaseClient, holder: string): Promise<void> {
  if (!holder) return;
  const stale = new Date(Date.now() - LOCK_STALE_MS).toISOString();
  const { error } = await client.from("updater_lock").update({ renewed_at: stale }).eq("id", 1).eq("holder", holder);
  if (error) throw new Error(error.message);
}

/** True when this holder still owns a lock that was renewed recently. */
export async function updaterHoldsLock(client: SupabaseClient, holder: string, now = Date.now()): Promise<boolean> {
  if (!holder) return false;
  const row = await readLock(client);
  if (!row || row.holder !== holder) return false;
  const renewed = Date.parse(row.renewed_at);
  return Number.isFinite(renewed) && now - renewed < LOCK_STALE_MS;
}
