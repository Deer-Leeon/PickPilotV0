/**
 * Publish the files the pages read. Only the nights that changed are built
 * again, only new files are uploaded, and the manifest goes last, so a stopped
 * run leaves the site on the previous save. Run it again and it carries on.
 *
 *   node --experimental-strip-types --import ./scripts/node-ts.mjs scripts/publish-studio-files.mts
 *   … publish-studio-files.mts --full    every night, then clear out unused files
 *   … publish-studio-files.mts --checked send only when the prices were last confirmed
 *   … publish-studio-files.mts --daily   the same, when the last one was over 20 hours ago or PUBLISH_BUILD was raised
 *   … publish-studio-files.mts --rebuild the same, only when PUBLISH_BUILD was raised
 *   … publish-studio-files.mts --live    the season scores and the live tapes only
 *
 * Run --full once after deploying a change to a calculation, or raise PUBLISH_BUILD.
 */
import { publishStudioFiles } from "../src/data/studioFiles/publishRun.ts";

process.exit(
  await publishStudioFiles({
    full: process.argv.includes("--full"),
    daily: process.argv.includes("--daily"),
    rebuild: process.argv.includes("--rebuild"),
    live: process.argv.includes("--live"),
    checked: process.argv.includes("--checked"),
    holder: process.env.PICKPILOT_HOLDER ?? "",
  }),
);
