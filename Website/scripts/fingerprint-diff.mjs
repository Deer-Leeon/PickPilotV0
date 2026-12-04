/**
 * Compares two fingerprints from `scripts/fingerprint.js`.
 *
 *   node scripts/fingerprint-diff.mjs <before.json[.gz]> <after.json[.gz]> [filter] [lines]
 *
 * For each page in both files, elements are lined up by tag and text, then it
 * prints how many were removed or added, how many changed size, whether the
 * document overflows, and the most common style changes (up to `lines`, 25 by
 * default). `filter` keeps only the pages whose key contains it, such as
 * "/nba/studio" or "1280 standOuts".
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const [beforePath, afterPath, filter = "", lines = "25"] = process.argv.slice(2);
if (!beforePath || !afterPath) {
  console.error("usage: node scripts/fingerprint-diff.mjs <before.json[.gz]> <after.json[.gz]> [filter] [lines]");
  process.exit(1);
}

const load = (path) => {
  const raw = readFileSync(path);
  return JSON.parse((path.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8"));
};
const before = load(beforePath);
const after = load(afterPath);
const FIELDS = ["tag", "text", "font", "line height", "color", "background", "background image", "border", "shadow", "x", "y", "w", "h"];
const STYLE_FIELDS = [2, 3, 4, 5, 6, 7, 8];
const signature = (item) => `${item[0]}|${item[1]}`;

for (const key of Object.keys(before).sort()) {
  if (!key.includes(filter) || !after[key]) continue;
  const a = before[key].items;
  const b = after[key].items;
  // Longest common run of tag and text, so an added row does not shift every comparison after it.
  const n = a.length;
  const m = b.length;
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] = signature(a[i]) === signature(b[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const changes = new Map();
  let removed = 0;
  let added = 0;
  let resized = 0;
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (signature(a[i]) === signature(b[j])) {
      for (const field of STYLE_FIELDS) {
        if (a[i][field] === b[j][field]) continue;
        const change = `${a[i][0]} "${a[i][1]}" ${FIELDS[field]}: ${a[i][field]} -> ${b[j][field]}`;
        changes.set(change, (changes.get(change) ?? 0) + 1);
      }
      if (a[i][11] !== b[j][11] || a[i][12] !== b[j][12]) resized++;
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      removed++;
      i++;
    } else {
      added++;
      j++;
    }
  }
  removed += n - i;
  added += m - j;
  console.log(`## ${key}: ${n} -> ${m} elements, -${removed} +${added}, size changed on ${resized}, document ${before[key].doc} -> ${after[key].doc}`);
  const sorted = [...changes].sort((x, y) => y[1] - x[1]).slice(0, Number(lines));
  for (const [change, count] of sorted) console.log(`  ${count}x ${change}`);
}
