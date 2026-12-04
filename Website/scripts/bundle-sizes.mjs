/**
 * What each prerendered page costs to load, read from a production build.
 *
 *   npm run build && node scripts/bundle-sizes.mjs [--chunks]
 *
 * For every page: the JavaScript its HTML loads (gzipped, and how many files),
 * its CSS (gzipped), the fonts it preloads, and the HTML itself. A page that
 * reads its URL prerenders only its shell, but that HTML still names the
 * route's chunks. `--chunks` adds every chunk those pages load, largest first,
 * with how many pages share it and the source modules inside it, which
 * explains where growth comes from. Run it from the Website folder.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const PAGES = [
  "nba/studio",
  "nba/studio/matchup",
  "nba/studio/players",
  "nba/studio/leaders",
  "nba/games",
  "nba/games/nyk-bos/odds",
  "nba/games/nyk-bos/lineups",
  "nba/games/nyk-bos/injuries",
  "nba/games/nyk-bos/comparison",
  "nba/players",
  "nba/players/jalen-brunson",
  "nba/leaders",
  "nba/broadcast",
  "nba/broadcast/matchup",
  "nba/broadcast/players",
  "nba/broadcast/leaders",
];

const build = join(process.cwd(), ".next");
if (!existsSync(join(build, "BUILD_ID"))) {
  console.error("No production build here. Run `npm run build` in the Website folder first.");
  process.exit(1);
}

const fileOf = (asset) => join(build, asset.replace(/^\/_next\//, ""));
const gzipped = new Map();
const gz = (asset) => {
  if (!gzipped.has(asset)) gzipped.set(asset, existsSync(fileOf(asset)) ? gzipSync(readFileSync(fileOf(asset))).length : 0);
  return gzipped.get(asset);
};
const raw = (asset) => (existsSync(fileOf(asset)) ? statSync(fileOf(asset)).size : 0);
const assets = (html, extension) => [...new Set([...html.matchAll(new RegExp(`/_next/static/[^"']+?\\.${extension}`, "g"))].map((match) => match[0]))];
const kb = (bytes) => String(Math.round(bytes / 1024)).padStart(4);
const sum = (list, size) => list.reduce((total, asset) => total + size(asset), 0);

const scriptsOf = {};
for (const page of PAGES) {
  const file = join(build, "server/app", `${page}.html`);
  if (!existsSync(file)) {
    console.log(`${page.padEnd(28)} no prerendered HTML`);
    continue;
  }
  const html = readFileSync(file, "utf8");
  const scripts = assets(html, "js");
  const styles = assets(html, "css");
  const fonts = assets(html, "woff2");
  scriptsOf[page] = scripts;
  console.log(
    `${page.padEnd(28)} js ${kb(sum(scripts, gz))} kB gz (${scripts.length} files) | css ${kb(sum(styles, gz))} kB gz | fonts preloaded ${fonts.length} (${Math.round(sum(fonts, raw) / 1024)} kB) | html ${kb(html.length)} kB`,
  );
}

if (process.argv.includes("--chunks")) {
  const pages = Object.keys(scriptsOf);
  const chunks = [...new Set(Object.values(scriptsOf).flat())].sort((a, b) => gz(b) - gz(a));
  console.log("\nchunk                                     kB gz  pages  modules (src/...)");
  for (const chunk of chunks) {
    const users = pages.filter((page) => scriptsOf[page].includes(chunk)).length;
    const text = readFileSync(fileOf(chunk), "utf8");
    const modules = [...new Set([...text.matchAll(/\[project\]\/(?:Website\/)?src\/([^\s"'\]]+?)\s*\[/g)].map((match) => match[1]))];
    const shown = modules.slice(0, 12).join(", ") + (modules.length > 12 ? ` ... +${modules.length - 12}` : "");
    console.log(`${chunk.split("/").pop().padEnd(42)} ${(gz(chunk) / 1024).toFixed(1).padStart(5)}  ${String(users).padStart(5)}  ${shown}`);
  }
}
