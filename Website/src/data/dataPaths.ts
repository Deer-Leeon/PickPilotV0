import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const website = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const root = resolve(website, "..");

/**
 * Where the updater keeps what it writes. `PICKPILOT_DATA` names a folder that
 * holds `nba/`, `cbb/`, `balldontlie/` and `cbb-vendor/`, as on Railway. Without
 * it, the saved files stay in the repo and the updater's own files in
 * `vendor-samples`.
 */
function dataRoot(): string | null {
  const named = process.env.PICKPILOT_DATA?.trim();
  return named ? resolve(named) : null;
}

export function nbaDir(): string {
  const data = dataRoot();
  return data ? resolve(data, "nba") : resolve(website, "src/data/fixtures/nba");
}

export function cbbDir(): string {
  const data = dataRoot();
  return data ? resolve(data, "cbb") : resolve(website, "src/data/fixtures/cbb");
}

export function balldontlieDir(): string {
  const data = dataRoot();
  return data ? resolve(data, "balldontlie") : resolve(root, "vendor-samples/balldontlie");
}

export function cbbVendorDir(): string {
  const data = dataRoot();
  return data ? resolve(data, "cbb-vendor") : resolve(root, "vendor-samples/cbb");
}

/** A secret from the environment, then from `.env` at the repo root. */
export function readSecret(name: string): string {
  const fromEnv = process.env[name]?.trim();
  if (fromEnv) return fromEnv;
  try {
    const line = readFileSync(resolve(root, ".env"), "utf8").split("\n").find((entry) => entry.startsWith(`${name}=`));
    return line?.slice(name.length + 1).trim() ?? "";
  } catch {
    return "";
  }
}
