/**
 * Full 2026-27 men's D-I college save. Railway's updater runs this. The
 * website reads the saved files and does not call a vendor.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-cbb.mts
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-cbb.mts --dates 2026-12-23,2026-12-24
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-cbb.mts --refresh scores --dates 2026-12-24,2026-12-25
 */
import { pullCbbSave } from "../Website/src/data/cbbPull.ts";
import type { CbbRefreshKind } from "../Website/src/data/cbbKeep.ts";

const datesEq = process.argv.find((arg) => arg.startsWith("--dates="));
const datesAt = process.argv.indexOf("--dates");
const datesFlag = datesEq ?? (datesAt >= 0 ? process.argv[datesAt + 1] : undefined);
const dates = datesFlag && !datesFlag.startsWith("--") ? datesFlag.replace(/^--dates=/, "").split(",").filter(Boolean) : undefined;

const refreshEq = process.argv.find((arg) => arg.startsWith("--refresh="));
const refreshAt = process.argv.indexOf("--refresh");
const refreshFlag = refreshEq ?? (refreshAt >= 0 ? process.argv[refreshAt + 1] : undefined);
const kinds = refreshFlag && !refreshFlag.startsWith("--") ? refreshFlag.replace(/^--refresh=/, "").split(",").filter(Boolean) : undefined;
const allowed = new Set<CbbRefreshKind>(["scores", "odds", "boxes", "slow"]);
const refresh = kinds?.filter((kind): kind is CbbRefreshKind => allowed.has(kind as CbbRefreshKind));

try {
  await pullCbbSave(dates ? { dates, refresh } : {});
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
