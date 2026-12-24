/**
 * Full 2026-27 men's D-I college save. Railway's updater runs this. The
 * website reads the saved files and does not call a vendor.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-cbb.mts
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-cbb.mts --dates 2026-12-23,2026-12-24
 */
import { pullCbbSave } from "../Website/src/data/cbbPull.ts";

const datesEq = process.argv.find((arg) => arg.startsWith("--dates="));
const datesAt = process.argv.indexOf("--dates");
const datesFlag = datesEq ?? (datesAt >= 0 ? process.argv[datesAt + 1] : undefined);
const dates = datesFlag && !datesFlag.startsWith("--") ? datesFlag.replace(/^--dates=/, "").split(",").filter(Boolean) : undefined;

try {
  await pullCbbSave(dates ? { dates } : {});
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
