/**
 * The fingerprint. It loads pages in hidden frames and records, for every
 * element on screen, its tag, first text, font size, line height, colours,
 * background, borders, shadow and box, plus whether the document is wider or
 * taller than the screen. Two fingerprints compared with
 * `scripts/fingerprint-diff.mjs` show what a change moved or restyled, so a
 * design that was not meant to change can be proven unchanged.
 *
 * Run it on a production server: paste this file into the browser console (or
 * evaluate it), then `await fingerprint()` for every page in `fingerprint.PAGES`,
 * panel closed at 390 and 1280px and Stand Outs docked at 1280px. Pass
 * `{ pages, runs }` to narrow it, where a run is `{ widths, panel }`. The result
 * is keyed "<width> <panel> <path>" and kept on `fingerprint.state.out`;
 * `fingerprint.download("name.json")` saves it as a file. A page that does not
 * load after two tries is recorded as "not loaded" and listed by
 * `fingerprint.failed()`; run those again with `{ pages, runs, keep: true }`,
 * which adds to the result instead of starting over.
 */
(() => {
  const PANEL_KEY = "pickpilot.panel";
  const PARALLEL = 2;

  const PAGES = {
    studio: ["/nba/studio", "/nba/studio/matchup?game=lal-mem", "/nba/studio/players?player=payton-pritchard", "/nba/studio/leaders"],
    classic: [
      "/nba/games",
      "/nba/games/nyk-bos/odds",
      "/nba/games/nyk-bos/lineups",
      "/nba/games/nyk-bos/lineups?rotation=full",
      "/nba/games/nyk-bos/injuries",
      "/nba/games/nyk-bos/comparison",
      "/nba/players",
      "/nba/players/josh-hart",
      "/nba/players/jayson-tatum",
      "/nba/leaders",
    ],
    broadcast: [
      "/nba/broadcast",
      "/nba/broadcast/matchup",
      "/nba/broadcast/matchup?game=lal-mem",
      "/nba/broadcast/players",
      "/nba/broadcast/players?view=court",
      "/nba/broadcast/players?view=radar",
      "/nba/broadcast/leaders",
      "/nba/broadcast/leaders?cat=TEAM",
    ],
  };
  const RUNS = [{ widths: [390, 1280] }, { widths: [1280], panel: "standOuts" }];

  const state = { running: false, done: false, finished: 0, total: 0, out: {} };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const setPanel = (view = null) => localStorage.setItem(PANEL_KEY, JSON.stringify({ state: { view }, version: 1 }));

  const loadingSelector = '[role="status"][aria-label^="Loading"]';
  /** Broadcast has no <main>. Its frame is the rail; the content area follows it, and is empty while the tab's data is on the way. */
  const BROADCAST_FRAME = 'nav[aria-label="Command center"]';

  function ready(win) {
    const doc = win.document;
    if (doc.readyState !== "complete") return false;
    if (doc.querySelector(loadingSelector)) return false;
    const frame = doc.querySelector("main") ?? doc.querySelector(BROADCAST_FRAME);
    if (!frame) return true;
    if (!Object.keys(frame).some((key) => key.startsWith("__reactFiber"))) return false;
    return !frame.matches(BROADCAST_FRAME) || !!frame.nextElementSibling?.textContent.trim();
  }

  function record(win) {
    const doc = win.document;
    const items = [];
    for (const el of doc.querySelectorAll("body *")) {
      if (el.closest("nextjs-portal, script, style")) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const css = win.getComputedStyle(el);
      const text = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.textContent.trim().slice(0, 24) : "";
      items.push([
        el.tagName,
        text,
        css.fontSize,
        css.lineHeight,
        css.color,
        css.backgroundColor,
        css.backgroundImage === "none" ? "" : css.backgroundImage.slice(0, 80),
        `${css.borderTopWidth} ${css.borderRightWidth} ${css.borderBottomWidth} ${css.borderLeftWidth} ${css.borderTopColor}`,
        css.boxShadow === "none" ? "" : css.boxShadow.slice(0, 60),
        Math.round(box.left),
        Math.round(box.top),
        Math.round(box.width),
        Math.round(box.height),
      ]);
    }
    const root = doc.documentElement;
    const overflows = root.scrollHeight > win.innerHeight + 1 || root.scrollWidth > win.innerWidth + 1;
    return { doc: overflows ? `${root.scrollWidth}x${root.scrollHeight}` : "ok", items };
  }

  /** A hidden frame does not run its transitions, so a toggle or a sliding panel would be recorded at its first frame. */
  function finishAnimations(doc) {
    for (const animation of doc.getAnimations()) {
      try {
        animation.finish();
      } catch {
        // An endless animation cannot finish; it keeps whatever frame it is on.
      }
    }
  }

  async function load(path, width) {
    const frame = document.createElement("iframe");
    frame.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${width < 640 ? 844 : 800}px;opacity:0;pointer-events:none;border:0;z-index:-1`;
    document.body.appendChild(frame);
    try {
      await new Promise((resolve) => {
        frame.onload = resolve;
        frame.src = path;
      });
      const end = Date.now() + 20000;
      while (Date.now() < end && !ready(frame.contentWindow)) await sleep(250);
      if (!ready(frame.contentWindow)) return null;
      // Rows draw their fades and fonts swap in after the first paint.
      await sleep(1500);
      finishAnimations(frame.contentWindow.document);
      return record(frame.contentWindow);
    } finally {
      frame.remove();
    }
  }

  /** A frame in a busy browser can stall before it hydrates, so a page gets a second try before it is marked as not loaded. */
  async function one(path, width) {
    return (await load(path, width)) ?? (await load(path, width)) ?? { doc: "not loaded", items: [] };
  }

  /** The keys whose page did not load, to run again with `{ keep: true }`. */
  const failed = () => Object.keys(state.out).filter((key) => state.out[key].doc === "not loaded");

  async function fingerprint({ pages = Object.values(PAGES).flat(), runs = RUNS, parallel = PARALLEL, keep = false } = {}) {
    const jobs = runs.map((run) => run.widths.flatMap((width) => pages.map((path) => ({ path, width, panel: run.panel ?? null }))));
    Object.assign(state, { running: true, done: false, finished: 0, total: jobs.flat().length, out: keep ? state.out : {} });
    // Frames share the saved panel choice, so each run is its own batch.
    for (const batch of jobs) {
      setPanel(batch[0]?.panel);
      await Promise.all(
        Array.from({ length: parallel }, async () => {
          while (batch.length) {
            const job = batch.shift();
            state.out[`${job.width} ${job.panel ?? "closed"} ${job.path}`] = await one(job.path, job.width);
            state.finished++;
          }
        }),
      );
    }
    setPanel();
    Object.assign(state, { running: false, done: true });
    return state.out;
  }

  function download(name = "fingerprints.json") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state.out)], { type: "application/json" }));
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  window.fingerprint = Object.assign(fingerprint, { state, PAGES, RUNS, download, failed });
})();
