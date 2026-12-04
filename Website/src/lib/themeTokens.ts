import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * The `#rrggbb` colour tokens declared in one selector's block of globals.css,
 * keyed without the `--color-` prefix. For tests only: it reads the file from disk.
 */
export function themeColorTokens(selector: string): Record<string, string> {
  const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`${selector} is not in globals.css`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)].map((match) => [match[1], match[2]]));
}
