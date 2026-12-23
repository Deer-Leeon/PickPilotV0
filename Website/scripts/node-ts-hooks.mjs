import { existsSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = resolvePath(dirname(fileURLToPath(import.meta.url)), "../src");

function withTs(specifier, parent) {
  if (specifier.startsWith("@/")) {
    const base = resolvePath(src, specifier.slice(2));
    if (existsSync(`${base}.ts`)) return pathToFileURL(`${base}.ts`).href;
    if (existsSync(`${base}.tsx`)) return pathToFileURL(`${base}.tsx`).href;
    if (existsSync(base)) return pathToFileURL(base).href;
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && parent) {
    const base = resolvePath(dirname(fileURLToPath(parent)), specifier);
    if (!specifier.endsWith(".ts") && !specifier.endsWith(".json") && existsSync(`${base}.ts`)) {
      return pathToFileURL(`${base}.ts`).href;
    }
  }
  return null;
}

/** The app imports JSON the bundler's way, without the `type` Node asks for. */
export async function load(url, context, nextLoad) {
  if (!url.endsWith(".json")) return nextLoad(url, context);
  return nextLoad(url, { ...context, format: "json", importAttributes: { ...context.importAttributes, type: "json" } });
}

export async function resolve(specifier, context, nextResolve) {
  const rewritten = withTs(specifier, context.parentURL);
  if (rewritten) return nextResolve(rewritten, context);
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith(".") && !specifier.endsWith(".ts") && !specifier.endsWith(".json")) {
      return nextResolve(`${specifier}.ts`, context);
    }
    throw error;
  }
}
