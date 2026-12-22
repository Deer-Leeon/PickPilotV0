import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const result = spawnSync(process.execPath, ["--experimental-strip-types", "--import", "./scripts/node-ts.mjs", "./scripts/apply-supabase.mts"], {
  cwd: resolve(root, "Website"),
  stdio: "inherit",
});
process.exit(result.status ?? 1);
