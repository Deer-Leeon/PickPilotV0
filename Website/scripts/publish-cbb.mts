/**
 * Publish the college snapshot and the small Studio files the pages read.
 * Studio college pages open from `cbb-read/studio/`. The snapshot stays the
 * whole-save copy. Only new files are uploaded, and a stopped run carries on.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-cbb.mts
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-cbb.mts --checked
 */
import { publishCbbFiles } from "../src/data/cbbStudioFiles/publishRun.ts";

process.exit(
  await publishCbbFiles({
    checked: process.argv.includes("--checked"),
    force: process.argv.includes("--force"),
    holder: process.env.PICKPILOT_HOLDER ?? "",
  }),
);
