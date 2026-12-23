import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface SupabaseEnv {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

function readEnvFile(path: string): Record<string, string> {
  try {
    const values: Record<string, string> = {};
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const cut = trimmed.indexOf("=");
      if (cut < 1) continue;
      const key = trimmed.slice(0, cut).trim();
      let value = trimmed.slice(cut + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      values[key] = value;
    }
    return values;
  } catch {
    return {};
  }
}

function fromFiles(): Record<string, string> {
  const website = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const root = resolve(website, "..");
  return {
    ...readEnvFile(resolve(root, ".env")),
    ...readEnvFile(resolve(website, ".env.local")),
    ...readEnvFile(resolve(website, ".env")),
  };
}

function pick(name: string, files: Record<string, string>): string {
  return (process.env[name] ?? files[name] ?? "").trim();
}

/** Phone tests set this so a production server still reads the saved JSON, even when `.env` has keys. */
export function phoneSavedFiles(): boolean {
  return process.env.PHONE_SAVED_FILES === "1";
}

/** Server keys. The service role never goes to the browser. */
export function readSupabaseEnv(): SupabaseEnv | null {
  if (phoneSavedFiles()) return null;
  const files = fromFiles();
  const url = pick("SUPABASE_URL", files) || pick("NEXT_PUBLIC_SUPABASE_URL", files);
  const anonKey = pick("SUPABASE_ANON_KEY", files) || pick("NEXT_PUBLIC_SUPABASE_ANON_KEY", files);
  const serviceRoleKey = pick("SUPABASE_SERVICE_ROLE_KEY", files);
  if (!url || !anonKey || !serviceRoleKey) return null;
  return { url, anonKey, serviceRoleKey };
}

/** Browser keys for the revision subscription. */
export function readPublicSupabaseEnv(): { url: string; anonKey: string } | null {
  if (phoneSavedFiles()) return null;
  const files = fromFiles();
  const url = pick("NEXT_PUBLIC_SUPABASE_URL", files) || pick("SUPABASE_URL", files);
  const anonKey = pick("NEXT_PUBLIC_SUPABASE_ANON_KEY", files) || pick("SUPABASE_ANON_KEY", files);
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function readDatabaseUrl(): string | null {
  return readDatabaseUrls()[0] ?? null;
}

/**
 * Direct Postgres first, then the East US session poolers.
 * The direct host is IPv6 on the Free plan. The pooler cluster index cannot be
 * guessed from the region, so aws-0, aws-1 and aws-2 are tried. Session port
 * 5432 is the one that can run a migration.
 */
export function readDatabaseUrls(): string[] {
  const files = fromFiles();
  const direct = pick("SUPABASE_DB_URL", files);
  if (direct) return [direct];
  const password = pick("SUPABASE_DB_PASSWORD", files);
  const url = pick("SUPABASE_URL", files) || pick("NEXT_PUBLIC_SUPABASE_URL", files);
  const ref = url.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  if (!password || !ref) return [];
  const encoded = encodeURIComponent(password);
  const pooler = (cluster: "aws-0" | "aws-1" | "aws-2", port: 5432 | 6543) =>
    `postgresql://postgres.${ref}:${encoded}@${cluster}-us-east-1.pooler.supabase.com:${port}/postgres`;
  return [
    `postgresql://postgres:${encoded}@db.${ref}.supabase.co:5432/postgres`,
    pooler("aws-0", 5432),
    pooler("aws-1", 5432),
    pooler("aws-2", 5432),
    pooler("aws-0", 6543),
    pooler("aws-1", 6543),
    pooler("aws-2", 6543),
  ];
}
