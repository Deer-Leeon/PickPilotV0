/**
 * The page check. It loads Classic's and Broadcast's pages in hidden frames,
 * from phone to laptop width, and lists what would look broken:
 *
 * - the page is wider than the screen;
 * - something sits off screen without a sideways scroller to reach it;
 * - text is clipped by a box that hides its overflow, or cut by an ellipsis or a line clamp;
 * - two pieces of text overlap;
 * - an area scrolls up and down inside another one, or, below 1024px, more than
 *   one area scrolls up and down (on the page, or in an open sheet);
 * - a sideways row has more to show but no fade at its edge;
 * - a tap misses a control: the centre of a button, link, field, tab or radio,
 *   once scrolled into view, lands on something else.
 *
 * Run it on a production server: paste this file into the browser console (or
 * evaluate it), then `await pageCheck()` for every Classic set, or
 * `await pageCheck({ cases: pageCheck.SETS.pages })` for one. Broadcast is not
 * part of the default run yet: `await pageCheck({ cases: pageCheck.SETS.broadcast })`. Pass `{ widths }`
 * to narrow the widths, and `{ parallel: 1 }` when a busy browser leaves pages
 * unloaded. Progress and the last report are kept on `pageCheck.state` for
 * tools that cannot wait on a long promise.
 *
 * A case is a path, or an object with `path` and any of:
 * - `widths`: the widths it applies to, such as a sheet that only exists on a phone;
 * - `panel`: "standOuts" or "slip", docked before the page loads (it docks from 1280px);
 * - `open`: the label a visible button starts with, or `click`: a CSS selector
 *   that opens a sheet. `press` is a selector that opens something in the page
 *   itself, which is then checked as the page;
 *   (with `nth` for a later match). The audit then covers the sheet, menu or
 *   popover it opens;
 * - `sheet: true` for a sheet the URL opens itself;
 * - `loading: true` to check the page's loading state while the page streams in.
 *   Production pages are prerendered and never show one, so run these on the
 *   dev server with the network throttled.
 *
 * `pageCheck.here()` checks the page the tab itself shows, at the tab's width,
 * and takes the same `open`, `click`, `sheet` and `loading`.
 */
(() => {
  const WIDTHS = [360, 390, 430, 768, 1024, 1280];
  const BELOW_DOCK = [360, 390, 430, 768, 1024];
  const BELOW_LG = [360, 390, 430, 768];
  const DOCKED = [1280];
  const PHONE = [360, 390, 430];
  /** From this width a page may have areas that scroll side by side: the page, the docked panel, the player page's roster and modules. */
  const SIDE_BY_SIDE = 1024;
  const PARALLEL = 4;
  const PANEL_KEY = "pickpilot.panel";

  const PAGES = [
    "/nba/games",
    "/nba/games/nyk-bos/odds",
    "/nba/games/nyk-bos/lineups",
    "/nba/games/nyk-bos/lineups?rotation=full",
    "/nba/games/nyk-bos/injuries",
    "/nba/games/nyk-bos/comparison",
    "/nba/games/nyk-bos/comparison?dir=home",
    "/nba/players",
    "/nba/players/jayson-tatum",
    "/nba/players/josh-hart?tab=all",
    "/nba/leaders",
    "/nba/leaders?cat=TEAM",
    "/nba/leaders?window=season",
    "/nba/games/not-a-game/odds",
    "/nba/players/not-a-player",
    "/xyz/games",
    "/nba/not-a-page",
  ];
  /** The filter drawer is a column beside the page from 1024px and a sheet below that. */
  const FILTERS = "/nba/players/josh-hart?panel=filters";
  const SHEET_PAGES = ["/nba/games", "/nba/games/nyk-bos/lineups", "/nba/players/jayson-tatum", "/nba/leaders", "/nba/players"];
  const PANEL_TRIGGER = { standOuts: '[data-panel-trigger="standOuts"]', slip: '[data-panel-trigger="slip"]' };
  const CRUMB_MENU = 'nav[aria-label="Breadcrumb"] button[aria-haspopup]';
  const TERM = 'main button.cursor-help';

  const BROADCAST_PAGES = [
    "/nba/broadcast",
    "/nba/broadcast?view=map",
    "/nba/broadcast/matchup",
    "/nba/broadcast/matchup?game=lal-mem",
    "/nba/broadcast/matchup?section=odds",
    "/nba/broadcast/matchup?section=injuries&rotation=full",
    "/nba/broadcast/matchup?section=comparison",
    "/nba/broadcast/matchup?rotation=full",
    "/nba/broadcast/players",
    "/nba/broadcast/players?tab=zones",
    "/nba/broadcast/players?stat=REB&trend=min",
    "/nba/broadcast/leaders",
    "/nba/broadcast/leaders?cat=TEAM",
    "/nba/broadcast/leaders?window=l5",
    "/nba/broadcast/leaders?view=chart",
  ];
  /** Broadcast's side panel: docked from 1280px, a sheet below that. */
  const BROADCAST_PANEL = [
    ...["standOuts", "slip"].map((panel) => ({ path: "/nba/broadcast", panel, widths: DOCKED })),
    ...["/nba/broadcast/players", "/nba/broadcast/leaders"].flatMap((path) => Object.values(PANEL_TRIGGER).map((click) => ({ path, click, widths: BELOW_DOCK }))),
  ];
  /** The phone path: every matchup section, a duel and the lineup card in the page, and the player and markets sheets. */
  const BROADCAST_PHONE = [
    ...["odds", "injuries", "comparison", "lineups"].map((section) => ({ path: `/nba/broadcast/matchup?section=${section}`, widths: PHONE })),
    { path: "/nba/broadcast/matchup", press: "[data-matchup-court] button", widths: PHONE },
    { path: "/nba/broadcast/matchup", press: "[data-open-lineup]", widths: PHONE },
    { path: "/nba/broadcast/players", open: "Change player", widths: PHONE },
    { path: "/nba/broadcast/players", open: "All markets", widths: PHONE },
  ];

  const SETS = {
    pages: [...PAGES, { path: FILTERS, widths: [1024, 1280] }],
    docked: [...PAGES, FILTERS].flatMap((path) => ["standOuts", "slip"].map((panel) => ({ path, panel, widths: DOCKED }))),
    sheets: [
      ...SHEET_PAGES.flatMap((path) => Object.values(PANEL_TRIGGER).map((click) => ({ path, click, widths: BELOW_DOCK }))),
      { path: "/nba/players/josh-hart", open: "Roster", widths: BELOW_LG },
      { path: FILTERS, sheet: true, widths: BELOW_LG },
    ],
    // The night is a menu only when there is more than one night; the mock slate has one.
    menus: [
      ...[null, "standOuts"].flatMap((panel) => [
        { path: "/nba/games/nyk-bos/lineups", click: CRUMB_MENU, panel, widths: DOCKED },
        { path: "/nba/players/jayson-tatum", click: CRUMB_MENU, panel, widths: DOCKED },
      ]),
      ...["/nba/players/josh-hart?tab=all", "/nba/games/nyk-bos/lineups", "/nba/games/nyk-bos/comparison", "/nba/leaders", "/nba/players"].map((path) => ({
        path,
        click: TERM,
        widths: [390, 1280],
      })),
    ],
    broadcast: [...BROADCAST_PAGES, ...BROADCAST_PANEL, ...BROADCAST_PHONE],
  };
  /** The default run. Broadcast joins it once its redesign is finished. */
  const CASES = Object.entries(SETS).flatMap(([name, cases]) => (name === "broadcast" ? [] : cases));

  const state = { running: false, done: false, finished: 0, total: 0, report: null };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function until(test, timeout) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const value = test();
      if (value) return value;
      await sleep(150);
    }
    return null;
  }

  const setPanel = (view = null) => localStorage.setItem(PANEL_KEY, JSON.stringify({ state: { view }, version: 1 }));

  /** Sheets and rows open at once, so nothing is measured halfway through moving. */
  function stillMotion(doc) {
    const style = doc.createElement("style");
    style.textContent = "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important}";
    doc.head.appendChild(style);
  }

  /**
   * Waits for two painted frames, so size observers have run and the rows have drawn their fades,
   * then until the page has stopped changing for `quiet` ms (at most `cap`). A hidden frame paints
   * rarely, so each frame is capped at a second.
   */
  async function settle(win, quiet = 300, cap = 3000) {
    for (let i = 0; i < 2; i++) await Promise.race([new Promise((resolve) => win.requestAnimationFrame(resolve)), sleep(1000)]);
    await new Promise((resolve) => {
      let timer;
      const done = () => {
        observer.disconnect();
        clearTimeout(timer);
        clearTimeout(limit);
        resolve();
      };
      const observer = new win.MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(done, quiet);
      });
      observer.observe(win.document.body, { subtree: true, childList: true, attributes: true, characterData: true });
      timer = setTimeout(done, quiet);
      const limit = setTimeout(done, cap);
    });
  }

  const loadingSelector = '[role="status"][aria-label^="Loading"]';

  function ready(win) {
    const doc = win.document;
    if (doc.readyState !== "complete") return false;
    if (doc.querySelector(loadingSelector)) return false;
    const frame = doc.querySelector("main");
    if (!frame) return true;
    return Object.keys(frame).some((key) => key.startsWith("__reactFiber"));
  }

  function findButton(win, entry) {
    const visible = (el) => el.getClientRects().length > 0;
    if (entry.click) return [...win.document.querySelectorAll(entry.click)].filter(visible)[entry.nth ?? 0];
    const label = (el) => (el.getAttribute("aria-label") || el.textContent || "").replace(/[^\w ]/g, "").trim();
    return [...win.document.querySelectorAll("button")].find((el) => visible(el) && label(el).startsWith(entry.open));
  }

  function audit(win, scope) {
    const doc = win.document;
    const vw = win.innerWidth;
    // Nothing moves while the audit runs, so each element's style and box are looked up once.
    const memo = (read) => {
      const cache = new Map();
      return (el) => {
        if (!cache.has(el)) cache.set(el, read(el));
        return cache.get(el);
      };
    };
    const css = memo((el) => win.getComputedStyle(el));
    const boxOf = memo((el) => el.getBoundingClientRect());
    const faded = memo((el) => css(el).opacity === "0" || (el.parentElement !== doc.documentElement && !!el.parentElement && faded(el.parentElement)));
    const issues = [];
    const flagged = new Map();

    const describe = (el) => {
      const text = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 48);
      const cls = typeof el.className === "string" ? el.className.split(/\s+/).slice(0, 4).join(".") : "";
      return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}${text ? ` "${text}"` : ""}`;
    };
    const add = (kind, el, detail) => {
      // One line per problem: text inside something already listed is the same problem.
      if ([...flagged].some(([other, otherKind]) => otherKind === kind && other.contains(el))) return;
      flagged.set(el, kind);
      issues.push(`${kind}: ${describe(el)}${detail ? ` (${detail})` : ""}`);
    };

    const scrolls = (value) => value === "auto" || value === "scroll";
    const hides = (value) => value === "hidden" || value === "clip";

    const shown = (el) => {
      if (el.getClientRects().length === 0 || el.closest(".sr-only")) return false;
      return css(el).visibility !== "hidden" && !faded(el);
    };

    const ownText = (el) => [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());

    const textRects = (el) => {
      const rects = [];
      for (const node of ownText(el)) {
        const range = doc.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) if (rect.width > 1 && rect.height > 1) rects.push(rect);
      }
      return rects;
    };

    /** The part of a rect left after every box above it that clips or scrolls. */
    const visiblePart = (el, rect) => {
      let { left, right, top, bottom } = rect;
      for (let node = el.parentElement; node && node !== doc.body; node = node.parentElement) {
        const style = css(node);
        const box = boxOf(node);
        if (scrolls(style.overflowX) || hides(style.overflowX)) {
          left = Math.max(left, box.left);
          right = Math.min(right, box.right);
        }
        if (scrolls(style.overflowY) || hides(style.overflowY)) {
          top = Math.max(top, box.top);
          bottom = Math.min(bottom, box.bottom);
        }
      }
      return right - left > 2 && bottom - top > 2 ? { left, right, top, bottom } : null;
    };

    /** The first box, from the element up, that hides part of the rect instead of letting it scroll into view. */
    const clipper = (el, rect) => {
      let x = true;
      let y = true;
      for (let node = el; node && node !== doc.body && (x || y); node = node.parentElement) {
        const style = css(node);
        const box = boxOf(node);
        if (x && hides(style.overflowX) && (rect.right > box.right + 1 || rect.left < box.left - 1)) return node;
        if (y && hides(style.overflowY) && (rect.bottom > box.bottom + 1 || rect.top < box.top - 1)) return node;
        if (scrolls(style.overflowX)) x = false;
        if (scrolls(style.overflowY)) y = false;
      }
      return null;
    };

    const inSideScroller = memo((el) => !!el.parentElement && (scrolls(css(el.parentElement).overflowX) || inSideScroller(el.parentElement)));

    if (doc.documentElement.scrollWidth > vw + 1) issues.push(`page wider than screen: ${doc.documentElement.scrollWidth}px`);

    const elements = [...scope.querySelectorAll("*")].filter((el) => el instanceof win.HTMLElement && !el.closest("nextjs-portal") && shown(el));
    const pieces = [];
    const verticalScrollers = [];

    for (const el of elements) {
      const style = css(el);

      if (scrolls(style.overflowY) && el.scrollHeight > el.clientHeight + 1) verticalScrollers.push(el);
      if (scrolls(style.overflowX) && el.scrollWidth > el.clientWidth + 1 && !/\bfade-(start|end)\b/.test(el.className)) {
        add("no fade", el, `${el.clientWidth}/${el.scrollWidth}px`);
      }

      const cuts = style.textOverflow === "ellipsis" ? el.scrollWidth > el.clientWidth + 1 : false;
      const clamps = style.webkitLineClamp && style.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 1;
      if (cuts || clamps) add("cut off", el);

      const rects = ownText(el).length ? textRects(el) : el.matches("img, input, button") ? [el.getBoundingClientRect()] : [];
      for (const rect of rects) {
        const box = clipper(el, rect);
        // A frame with no text of its own around an image is a crop, such as a headshot in its circle.
        const crop = box && el.matches("img") && !box.textContent.trim();
        if (box && !crop) {
          const cut = css(box).textOverflow === "ellipsis" || css(box).webkitLineClamp !== "none";
          add(cut ? "cut off" : "clipped", el);
        } else if ((rect.right > vw + 1 || rect.left < -1) && !inSideScroller(el)) {
          add("off screen", el, `${Math.round(rect.left)}..${Math.round(rect.right)}px`);
        }
        if (ownText(el).length) {
          const part = visiblePart(el, rect);
          if (part) pieces.push({ el, rect: part });
        }
      }
    }

    pieces.sort((a, b) => a.rect.top - b.rect.top);
    for (let i = 0; i < pieces.length; i++) {
      const a = pieces[i];
      for (let j = i + 1; j < pieces.length && pieces[j].rect.top < a.rect.bottom - 2; j++) {
        const b = pieces[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const width = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const height = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (width > 2 && height > 2) add("overlap", a.el, `with ${describe(b.el)}`);
      }
    }

    const short = (el) => describe(el).slice(0, 70);
    for (const inner of verticalScrollers) {
      const outer = verticalScrollers.find((other) => other !== inner && other.contains(inner));
      if (outer) issues.push(`scrolls inside a scroller: ${short(inner)} in ${short(outer)}`);
    }
    if (vw < SIDE_BY_SIDE && verticalScrollers.length > 1) {
      issues.push(`${verticalScrollers.length} areas scroll up and down: ${verticalScrollers.map(short).join(" | ")}`);
    }

    const tapRoots = scope.getAttribute("role") === "dialog"
      ? [scope]
      : [scope.querySelector("main"), ...scope.querySelectorAll('nav[aria-label="Command center"]')].filter(Boolean);
    for (const root of tapRoots) {
      for (const el of root.querySelectorAll("button, a[href], input, select, textarea, [role='tab'], [role='radio']")) {
        if (!(el instanceof win.HTMLElement) || !shown(el)) continue;
        if (el.matches(":disabled") || el.getAttribute("aria-disabled") === "true") continue;
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) continue;
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        if (x < 0 || y < 0 || x > vw || y > win.innerHeight) {
          add("tap", el, "centre stays off screen");
          continue;
        }
        const hit = win.document.elementFromPoint(x, y);
        if (hit && (el.contains(hit) || hit.contains(el))) continue;
        add("tap", el, `covered by ${hit ? describe(hit) : "nothing"}`);
      }
    }
    return issues;
  }

  async function runCase(entry, width) {
    const frame = document.createElement("iframe");
    frame.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${width < 640 ? 844 : 800}px;opacity:0;pointer-events:none;border:0;z-index:-1`;
    document.body.appendChild(frame);
    try {
      // A loading state is gone by the time the frame fires load, so it is looked for while the page streams.
      const loaded = new Promise((resolve) => {
        frame.onload = resolve;
        frame.src = entry.path;
      });
      if (!entry.loading) await loaded;
      return await inspect(frame.contentWindow, entry);
    } catch (error) {
      return [`setup: ${error}`];
    } finally {
      frame.remove();
    }
  }

  async function inspect(win, entry) {
    if (entry.loading) {
      // Judged once the styles have arrived and the skeleton has a size, not on the bare markup.
      const styled = (doc) => [...doc.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet);
      const skeleton = await until(() => {
        const doc = win.document;
        return styled(doc) && [...doc.querySelectorAll(loadingSelector)].find((el) => el.getBoundingClientRect().height > 40);
      }, 15000);
      if (!skeleton) return ["setup: no loading state on screen"];
      stillMotion(win.document);
      return audit(win, win.document.body);
    }
    stillMotion(win.document);
    if (!(await until(() => ready(win), 15000))) return ["setup: the page did not finish loading"];
    await settle(win);

    let scope = win.document.body;
    if (entry.press) {
      const button = findButton(win, { click: entry.press, nth: entry.nth });
      if (!button) return [`setup: no visible "${entry.press}" control`];
      button.click();
      await settle(win);
    }
    const opens = entry.open || entry.click;
    if (opens) {
      const button = findButton(win, entry);
      if (!button) return [`setup: no visible "${opens}" button`];
      button.click();
    }
    if (opens || entry.sheet) {
      const dialog = await until(() => win.document.querySelector('[role="dialog"]'), 10000);
      if (!dialog) return ["setup: the sheet did not open"];
      await settle(win);
      scope = dialog;
    }
    return audit(win, scope);
  }

  /** Checks the page this tab shows, at the tab's own width. Use it when frames stall, and for loading states. */
  const here = (entry = {}) => inspect(window, entry);

  const nameOf = ({ entry, width }) => {
    const extra = [entry.panel && `panel ${entry.panel}`, entry.open, entry.press && `press ${entry.press}`, entry.click && `${entry.click}${entry.nth ? ` #${entry.nth}` : ""}`, entry.sheet && "sheet"].filter(Boolean);
    return `${width} ${entry.path}${extra.length ? ` [${extra.join(", ")}]` : ""}`;
  };

  async function pageCheck({ cases = CASES, widths = WIDTHS, parallel = PARALLEL } = {}) {
    const entries = cases.map((entry) => (typeof entry === "string" ? { path: entry } : entry));
    const jobs = widths.flatMap((width) => entries.filter((entry) => !entry.widths || entry.widths.includes(width)).map((entry) => ({ entry, width })));
    // Frames share the saved panel choice (a sheet below 1280px is not saved), so each choice runs as its own parallel batch.
    const batches = Object.values(Object.groupBy(jobs, (job) => job.entry.panel ?? "closed"));
    const issues = {};

    Object.assign(state, { running: true, done: false, finished: 0, total: jobs.length, report: null });

    const run = async (job) => {
      setPanel(job.entry.panel);
      let found = await runCase(job.entry, job.width);
      // A frame in a busy browser can stall before it hydrates; that is the browser, not the page.
      if (found.some((issue) => issue.startsWith("setup:"))) {
        setPanel(job.entry.panel);
        found = await runCase(job.entry, job.width);
      }
      if (found.length) issues[nameOf(job)] = found;
      state.finished++;
    };

    for (const batch of batches) {
      await Promise.all(
        Array.from({ length: parallel }, async () => {
          while (batch.length) await run(batch.shift());
        }),
      );
    }
    setPanel();

    const report = { checked: jobs.length, withIssues: Object.keys(issues).length, issues };
    Object.assign(state, { running: false, done: true, report });
    return report;
  }

  window.pageCheck = Object.assign(pageCheck, { state, SETS, CASES, WIDTHS, here });
})();
