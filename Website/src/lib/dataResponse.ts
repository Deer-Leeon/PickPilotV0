/** How long an answer may be reused. Seconds in the shared cache, and in the reader's browser. */
interface Reuse {
  shared: number;
  browser: number;
}

const YEAR = 31_536_000;

/** An answer named by its content. The same address never means anything else. */
export const FOREVER: Reuse = { shared: YEAR, browser: YEAR };

/** A JSON answer for the open page. Null is a missing file, and is never kept. */
export function dataResponse(value: unknown, reuse: Reuse | null): Response {
  if (value === null) return Response.json(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  const cache = reuse ? `public, max-age=${reuse.browser}, s-maxage=${reuse.shared}${reuse === FOREVER ? ", immutable" : ""}` : "no-store";
  return Response.json(value, { headers: { "Cache-Control": cache } });
}
