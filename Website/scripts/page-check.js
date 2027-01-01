/**
 * The page check. It loads Studio's pages and the map in hidden frames,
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
 * Phone mode (`phone: true`, see `docs/PHONE.md`) adds three checks, and adds
 * the top bar and every navigation to the controls a tap is tried on:
 *
 * - `small tap`: a control answers less than a 44px square around its centre;
 * - `chrome`: what stays put while the page scrolls (bars, sticky headers)
 *   takes more than a quarter of the screen's height;
 * - `zooms on focus`: a field with type under 16px, which iOS zooms in on.
 *
 * Run it on a production server: paste this file into the browser console (or
 * evaluate it), then `await pageCheck()` for every set, or
 * `await pageCheck({ cases: pageCheck.SETS.pages })` for one. Pass `{ widths }`
 * to narrow the widths, `{ phone: true }` for the phone checks, and `{ parallel: 1 }` when a busy browser leaves pages
 * unloaded. Progress and the last report are kept on `pageCheck.state` for
 * tools that cannot wait on a long promise.
 *
 * A case is a path, or an object with `path` and any of:
 * - `widths`: the widths it applies to, such as a sheet that only exists on a phone;
 * - `panel`: "standOuts" or "slip", docked before the page loads (it docks from 1280px);
 * - `open`: the label a visible button starts with, or `click`: a CSS selector
 *   that opens a sheet. `press` is a selector that opens something in the page
 *   itself, which is then checked as the page. `then` is a selector clicked
 *   after that sheet is open, so the check covers the view it switches to;
 *   (with `nth` for a later match). The audit then covers the sheet, menu or
 *   popover it opens;
 * - `sheet: true` for a sheet the URL opens itself;
 * - `loading: true` to check the page's loading state while the page streams in.
 *   Production pages are prerendered and never show one, so run these on the
 *   dev server with the network throttled.
 *
 * `pageCheck.here()` checks the page the tab itself shows, at the tab's width,
 * and takes the same `open`, `click`, `press`, `sheet`, `loading` and `phone`.
 * The phone tests (`e2e/phone/`) call it in a phone-sized browser.
 */
(() => {
  const WIDTHS = [360, 390, 430, 768, 1024, 1280];
  const BELOW_DOCK = [360, 390, 430, 768, 1024];
  const BELOW_LG = [360, 390, 430, 768];
  const DOCKED = [1280];
  /** From this width a page may have areas that scroll side by side: the page, the docked panel and Players' roster column. */
  const SIDE_BY_SIDE = 1024;
  const PARALLEL = 4;
  const PANEL_KEY = "pickpilot.panel";
  /** Phone mode: the smallest square a control answers taps in, the share of the screen the bars may keep, and the smallest field type iOS does not zoom on. */
  const TAP_SIZE = 44;
  const CHROME_SHARE = 0.25;
  const FIELD_TYPE = 16;
  const TYPED_FIELDS = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="hidden"], [type="button"], [type="submit"], [type="reset"], [type="color"], [type="file"]), select, textarea';

  const MATCHUP = "/nba/studio/matchup?date=2026-12-10&game=chi-orl";
  const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl";
  const BOARD = "/nba/studio/players?date=2026-12-10";
  const TEAM = "/nba/studio/team?team=bos&date=2026-12-10";
  const PAGES = [
    "/nba/studio",
    MATCHUP,
    ...["court", "lineups", "players", "share", "injuries"].map((section) => `${MATCHUP}&section=${section}`),
    BOARD,
    `${BOARD}&games=chi-orl`,
    `${BOARD}&games=chi-orl,por-dal&cats=PTS,AST,REB,3PM,PA,PR,RA,PRA&sample=season&sort=hitRate`,
    `${BOARD}&find=bulls+guards+l5`,
    `${BOARD}&find=bulls`,
    `${BOARD}&find=gideyy`,
    `${BOARD}&find=zzzzzzzz`,
    PLAYER,
    `${PLAYER}&only=1&cat=REB`,
    `${PLAYER}&cat=PRA&stat=PRA`,
    `${PLAYER}&q=celtics+guards`,
    `${PLAYER}&q=tadom`,
    `${PLAYER}&tab=log`,
    `${PLAYER}&trend=min`,
    "/nba/studio/leaders",
    "/nba/studio/leaders?window=season",
    TEAM,
    "/nba/studio/map",
    "/nba/studio/map?view=map",
    "/xyz/studio",
    "/nba/not-a-page",
  ];
  /** The pages with a side panel: docked from 1280px, a sheet below that. The map has none. */
  const PANEL_PAGES = ["/nba/studio", MATCHUP, PLAYER, "/nba/studio/leaders", TEAM];
  const PANEL_TRIGGER = { standOuts: '[data-panel-trigger="standOuts"]', slip: '[data-panel-trigger="slip"]' };
  const TERM = 'main button.cursor-help';

  const SETS = {
    pages: PAGES,
    docked: [...PANEL_PAGES, `${PLAYER}&cat=PRA&stat=PRA`].flatMap((path) => ["standOuts", "slip"].map((panel) => ({ path, panel, widths: DOCKED }))),
    sheets: [
      ...PANEL_PAGES.flatMap((path) => Object.values(PANEL_TRIGGER).map((click) => ({ path, click, widths: BELOW_DOCK }))),
      { path: `${PLAYER}&q=celtics+guards`, open: "Change player", widths: BELOW_LG },
      { path: `${PLAYER}&q=tadom`, open: "Change player", widths: BELOW_LG },
      { path: PLAYER, open: "Change player", widths: BELOW_LG },
      { path: `${PLAYER}&cat=PRA&stat=PRA`, open: "Change player", widths: BELOW_LG },
      { path: PLAYER, open: "All markets", widths: WIDTHS },
      ...["games", "stats", "sample"].map((menu) => ({ path: BOARD, click: `[data-board-menu="${menu}"] > button`, widths: WIDTHS })),
      { path: BOARD, click: '[data-board-menu="sort"] > button', widths: [360, 390, 430] },
    ],
    menus: [MATCHUP, PLAYER, "/nba/studio/leaders"].map((path) => ({ path, click: TERM, widths: [390, 1280] })),
  };
  const CASES = Object.values(SETS).flat();

  const state = { running: false, done: false, finished: 0, total: 0, report: null };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function until(test, timeout) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const value = test();
      if (value) return value;
      await sleep(16);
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
    // The page slot marks <html> once its tree has hydrated. A fiber on main can exist while the skeleton is still up.
    if (doc.querySelector("main") && !doc.documentElement.hasAttribute("data-hydrated")) return false;
    const frame = doc.querySelector("main");
    if (!frame) return true;
    return Object.keys(frame).some((key) => key.startsWith("__reactFiber"));
  }

  function findButton(win, entry) {
    const visible = (el) => el.getClientRects().length > 0;
    if (entry.click) return [...win.document.querySelectorAll(entry.click)].filter(visible)[entry.nth ?? 0];
    const label = (el) => (el.getAttribute("aria-label") || el.textContent || "").replace(/[^\w ]/g, "").trim();
    return [...win.document.querySelectorAll("button, input[type='checkbox']")].find((el) => visible(el) && label(el).startsWith(entry.open));
  }

  /**
   * What stays put while the page scrolls: the main area that scrolls up and down is scrolled a
   * little, then the centre line is probed from the top and from the bottom until it reaches content
   * that moves with it. Returns the heights above and below that content, or null for a page with
   * no such area (the map). Waits two frames after each scroll, so a header that folds on a scroll
   * down has folded when it is measured. Motion is already stilled, so the fold does not need the
   * longer quiet wait the rest of the check uses. Runs before the audit reads any box, and puts
   * the scroll back.
   */
  async function measureChrome(win) {
    const doc = win.document;
    const scrolls = (el) => /^(auto|scroll)$/.test(win.getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1;
    const scroller = [...doc.querySelectorAll("main, main *")]
      .filter((el) => el instanceof win.HTMLElement && el.getClientRects().length && scrolls(el))
      .sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
    if (!scroller) return null;

    const paint = async () => {
      for (let i = 0; i < 2; i++) await Promise.race([new Promise((resolve) => win.requestAnimationFrame(resolve)), sleep(1000)]);
    };

    const before = scroller.scrollTop;
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    // Always move down. A scroll up opens the folding header, so the reading would count the row the rule folds away.
    scroller.scrollTop = Math.min(max, Math.max(before + 400, Math.min(400, max)));
    await paint();
    const stays = (el) => {
      for (let node = el; node && node !== scroller; node = node.parentElement) {
        if (/^(sticky|fixed)$/.test(win.getComputedStyle(node).position)) return true;
      }
      return false;
    };
    const moves = (y) => {
      const hit = doc.elementFromPoint(win.innerWidth / 2, y);
      return !!hit && scroller.contains(hit) && !stays(hit);
    };
    const height = win.innerHeight;
    let top = 0;
    while (top < height && !moves(top)) top += 2;
    let bottom = 0;
    while (bottom < height - top && !moves(height - 1 - bottom)) bottom += 2;
    scroller.scrollTop = before;
    await paint();
    return { top, bottom };
  }

  /** The chrome reading the audit needs: only a phone audit of the whole page takes one. */
  const chromeFor = (win, scope, phone) => (phone && scope === win.document.body ? measureChrome(win) : null);

  function audit(win, scope, phone = false, chrome = null) {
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

    const scrollerOf = memo((el) => {
      for (let node = el.parentElement; node && node !== doc.body; node = node.parentElement) if (scrolls(css(node).overflowY)) return node;
      return null;
    });
    const opaque = (color) => /^rgb\(/.test(color) || /^rgba\(.*,\s*1\)$/.test(color);
    /** Solid headers stuck to the top of a scrolled list. What has scrolled under them is out of sight. */
    const covers = [...scope.querySelectorAll("*")].filter((el) => {
      if (!(el instanceof win.HTMLElement) || css(el).position !== "sticky" || !opaque(css(el).backgroundColor)) return false;
      const scroller = scrollerOf(el);
      return !!scroller && scroller.scrollTop > 0 && Math.abs(boxOf(el).top - boxOf(scroller).top) < 1;
    });

    /** The part of a rect left after every box above it that clips or scrolls, and any header it scrolled under. */
    const visiblePart = (el, rect) => {
      let { left, right, top, bottom } = rect;
      for (const cover of covers) {
        const box = boxOf(cover);
        if (!cover.contains(el) && scrollerOf(el) === scrollerOf(cover) && left >= box.left - 1 && right <= box.right + 1) top = Math.max(top, box.bottom);
      }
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
    if (chrome && chrome.top + chrome.bottom > win.innerHeight * CHROME_SHARE) {
      const share = Math.round(((chrome.top + chrome.bottom) / win.innerHeight) * 100);
      issues.push(`chrome: the bars that stay put take more than a quarter of the screen (top ${chrome.top}px + bottom ${chrome.bottom}px = ${share}%)`);
    }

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

    if (phone) {
      for (const field of scope.querySelectorAll(TYPED_FIELDS)) {
        if (!(field instanceof win.HTMLElement) || !shown(field)) continue;
        const size = parseFloat(css(field).fontSize);
        if (size < FIELD_TYPE) add("zooms on focus", field, `${size}px`);
      }
    }

    // Phone mode tries every bar's controls too: on a phone they are what the thumb reaches for.
    const barRoots = phone ? ["header", "nav"] : ['nav[aria-label="Command center"]'];
    const tapRoots = scope.getAttribute("role") === "dialog"
      ? [scope]
      : [scope.querySelector("main"), ...scope.querySelectorAll(barRoots.join(", "))].filter(Boolean);
    const answers = (el, x, y) => {
      const hit = win.document.elementFromPoint(x, y);
      return !!hit && (el.contains(hit) || hit.contains(el));
    };
    const tried = new Set();
    for (const root of tapRoots) {
      for (const el of root.querySelectorAll("button, a[href], input, select, textarea, [role='tab'], [role='radio']")) {
        if (!(el instanceof win.HTMLElement) || !shown(el) || tried.has(el)) continue;
        tried.add(el);
        if (el.matches(":disabled") || el.getAttribute("aria-disabled") === "true") continue;
        // A pointer-only shortcut, such as a card's whole-area link, repeats a control that is checked on its own.
        if (el.closest("[aria-hidden='true']")) continue;
        // Centred, so the square is tried where a thumb taps it, not pressed against a fixed bar by a fractional scroll.
        el.scrollIntoView({ block: "center", inline: "nearest" });
        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) continue;
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        if (x < 0 || y < 0 || x > vw || y > win.innerHeight) {
          add("tap", el, "centre stays off screen");
          continue;
        }
        if (!answers(el, x, y)) {
          const hit = win.document.elementFromPoint(x, y);
          add("tap", el, `covered by ${hit ? describe(hit) : "nothing"}`);
          continue;
        }
        if (phone) {
          // The corners of the square around the centre, kept on screen: the part past the edge cannot be tapped anyway.
          const reach = TAP_SIZE / 2 - 1;
          const xs = [Math.max(0, x - reach), Math.min(vw - 1, x + reach)];
          const ys = [Math.max(0, y - reach), Math.min(win.innerHeight - 1, y + reach)];
          const short = xs.some((px) => ys.some((py) => !answers(el, px, py)));
          if (short) add("small tap", el, `${Math.round(box.width)}x${Math.round(box.height)}px`);
        }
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

  /** Waits for the page, then opens what the case asks for. Returns the area to audit, or the setup problem. */
  async function prepare(win, entry) {
    if (entry.loading) {
      // Judged once the styles have arrived and the skeleton has a size, not on the bare markup.
      const styled = (doc) => [...doc.querySelectorAll('link[rel="stylesheet"]')].every((link) => link.sheet);
      const skeleton = await until(() => {
        const doc = win.document;
        return styled(doc) && [...doc.querySelectorAll(loadingSelector)].find((el) => el.getBoundingClientRect().height > 40);
      }, 15000);
      if (!skeleton) return { setup: "setup: no loading state on screen" };
      stillMotion(win.document);
      return { scope: win.document.body };
    }
    stillMotion(win.document);
    // Phone tests still wait up to 15s for hydration; a shorter cap marked a slow first paint as a failed setup.
    const readyMs = 15000;
    const settleNow = () => (entry.phone ? settle(win, 100, 1000) : settle(win));
    if (!(await until(() => ready(win), readyMs))) return { setup: "setup: the page did not finish loading" };
    await settleNow();

    let scope = win.document.body;
    if (entry.press) {
      const button = findButton(win, { click: entry.press, nth: entry.nth });
      if (!button) return { setup: `setup: no visible "${entry.press}" control` };
      button.click();
      await settleNow();
    }
    const opens = entry.open || entry.click;
    if (opens) {
      const button = findButton(win, entry);
      if (!button) return { setup: `setup: no visible "${opens}" control` };
      button.click();
    }
    if (opens || entry.sheet) {
      const dialog = await until(() => win.document.querySelector('[role="dialog"]'), 10000);
      if (!dialog) return { setup: "setup: the sheet did not open" };
      await settleNow();
      scope = dialog;
    }
    if (entry.then) {
      const next = findButton(win, { click: entry.then });
      if (!next) return { setup: `setup: no visible "${entry.then}" control` };
      next.click();
      await settleNow();
    }
    return { scope };
  }

  async function inspect(win, entry) {
    const { scope, setup } = await prepare(win, entry);
    return setup ? [setup] : audit(win, scope, entry.phone, await chromeFor(win, scope, entry.phone));
  }

  /** Checks the page this tab shows, at the tab's own width. Use it when frames stall, and for loading states. */
  const here = (entry = {}) => inspect(window, entry);

  /**
   * `here` in two steps, for a tool that looks at the page in between (the phone tests take their
   * screenshot there, before the tap check scrolls each control into view): `open` waits and opens
   * what the case asks for and returns the setup problem, if any; `audit` then checks what was opened.
   */
  let opened = null;
  here.open = async (entry = {}) => {
    const { scope, setup } = await prepare(window, entry);
    opened = setup ? null : { scope, entry };
    return setup ? [setup] : [];
  };
  here.audit = async () => (opened ? audit(window, opened.scope, opened.entry.phone, await chromeFor(window, opened.scope, opened.entry.phone)) : ["setup: nothing opened"]);

  const nameOf = ({ entry, width }) => {
    const extra = [entry.panel && `panel ${entry.panel}`, entry.open, entry.press && `press ${entry.press}`, entry.click && `${entry.click}${entry.nth ? ` #${entry.nth}` : ""}`, entry.sheet && "sheet"].filter(Boolean);
    return `${width} ${entry.path}${extra.length ? ` [${extra.join(", ")}]` : ""}`;
  };

  async function pageCheck({ cases = CASES, widths = WIDTHS, parallel = PARALLEL, phone = false } = {}) {
    const entries = cases.map((entry) => ({ phone, ...(typeof entry === "string" ? { path: entry } : entry) }));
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
