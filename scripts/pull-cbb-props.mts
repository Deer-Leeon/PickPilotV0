/**
 * College player props from the Odds API. Railway's updater runs this after
 * the college schedule is current. The website reads the saved file.
 *
 *   node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-cbb-props.mts
 */
import { pullCbbProps } from "../Website/src/data/cbbPropsPull.ts";

try {
  await pullCbbProps();
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
