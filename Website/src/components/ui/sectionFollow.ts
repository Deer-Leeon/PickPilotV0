/**
 * The section underline, inlined into the server HTML. It does not wait on
 * React: a click marks that tab at once, and scrolling the page scroller
 * moves the line to the section at the reading line (the same rule as
 * `activeSection`: 24px past the scroller's top, and the last section once
 * it has come within 160px of that line at the bottom).
 *
 * The ids are `sectionElementId` (`matchup-` plus the section). The matching
 * rules live in `globals.css`.
 */
export const SECTION_FOLLOW_SCRIPT = `(function () {
  if (window.__sectionFollow) return;
  window.__sectionFollow = 1;
  var GAP = 24;
  var NEAR = 160;
  var HOLD_MS = 1000;
  var KNOWN = {
    "matchup-odds": 1,
    "matchup-court": 1,
    "matchup-lineups": 1,
    "matchup-players": 1,
    "matchup-share": 1,
    "matchup-top25": 1,
    "matchup-splits": 1,
    "matchup-bench": 1,
    "matchup-injuries": 1,
    "matchup-game": 1
  };
  var current = "";
  var holdUntil = 0;
  var hashLock = false;
  var pinned = false;
  var ownScroll = false;
  var scrollQueued = false;
  var bound = null;
  var searched = false;
  var laid = false;
  var boxes = typeof WeakSet === "function" ? new WeakSet() : null;

  function mark(id) {
    if (!KNOWN[id]) return;
    current = id;
    document.documentElement.setAttribute("data-reading-section", id);
    var bar = document.querySelector("[data-section-nav]");
    if (!bar) return;
    var links = bar.querySelectorAll("a[href^='#']");
    var link = null;
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute("href") === "#" + id) link = links[i];
    }
    if (!link) return;
    var box = bar.getBoundingClientRect();
    var edge = link.getBoundingClientRect();
    if (edge.left < box.left + 8) bar.scrollLeft -= box.left + 8 - edge.left;
    else if (edge.right > box.right - 8) bar.scrollLeft += edge.right - (box.right - 8);
  }

  function scrollerOf(bar) {
    var link = bar.querySelector("a[href^='#']");
    if (!link) return null;
    var el = document.getElementById(link.getAttribute("href").slice(1));
    return el ? el.closest("[data-page-scroller]") : null;
  }

  function place(id) {
    var el = document.getElementById(id);
    if (!el || el.getBoundingClientRect().height < 1) return false;
    var box = el.closest("[data-page-scroller]");
    if (!box) return false;
    var top = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    var landing = id === "matchup-odds" ? 0 : Math.max(0, top - 12);
    if (Math.abs(box.scrollTop - landing) > 2) {
      ownScroll = true;
      box.scrollTop = landing;
      ownScroll = false;
    }
    return true;
  }

  // Every scroll frame asks for the bar. Searching the whole page each time is wasted on pages without one.
  function findBar() {
    if (bound && bound.isConnected) return bound;
    if (searched && !bound) return null;
    return document.querySelector("[data-section-nav]");
  }

  function read() {
    if (hashLock || pinned || Date.now() < holdUntil) return;
    var bar = findBar();
    if (!bar) return;
    var box = scrollerOf(bar);
    if (!box) return;
    var origin = box.getBoundingClientRect().top;
    var links = bar.querySelectorAll("a[href^='#']");
    var chosen = "";
    var last = "";
    var lastTop = 0;
    var seen = 0;
    for (var i = 0; i < links.length; i++) {
      var id = links[i].getAttribute("href").slice(1);
      if (!KNOWN[id]) continue;
      var el = document.getElementById(id);
      if (!el) continue;
      seen++;
      var top = el.getBoundingClientRect().top - origin;
      if (!chosen) chosen = id;
      if (top <= GAP) chosen = id;
      last = id;
      lastTop = top;
    }
    if (!chosen) return;
    var atBottom = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    if (atBottom && lastTop <= GAP + NEAR) chosen = last;
    mark(chosen);
    if (seen === links.length && links.length > 0) laid = true;
  }

  function watchBox(bar) {
    if (!boxes || typeof ResizeObserver !== "function") return;
    var box = scrollerOf(bar);
    if (!box || boxes.has(box)) return;
    boxes.add(box);
    new ResizeObserver(function () {
      if (pinned || Date.now() < holdUntil) return;
      read();
    }).observe(box);
  }

  function tryHash() {
    if (!hashLock || !KNOWN[startHash]) return false;
    if (!place(startHash)) return false;
    mark(startHash);
    pinned = true;
    hashLock = false;
    return true;
  }

  document.addEventListener("scroll", function (event) {
    if (ownScroll || hashLock) return;
    var box = event.target;
    if (!box || !box.matches || !box.matches("[data-page-scroller]")) return;
    pinned = false;
    if (searched && !bound) return;
    if (Date.now() < holdUntil || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () {
      scrollQueued = false;
      read();
    });
  }, true);

  document.addEventListener("scrollend", function (event) {
    var target = event.target;
    if (!target || !target.matches || !target.matches("[data-page-scroller]")) return;
    // Leave the clicked tab in place. A short last section cannot reach the
    // reading line, and measuring again would hand the line back.
    requestAnimationFrame(function () { holdUntil = 0; });
  }, true);

  function tabLink(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
    var node = event.target;
    if (!node || !node.closest) return null;
    return node.closest("[data-section-nav] a[href^='#']");
  }

  document.addEventListener("click", function (event) {
    var link = tabLink(event);
    if (!link) return;
    hashLock = false;
    pinned = false;
    holdUntil = Date.now() + HOLD_MS;
    mark(link.getAttribute("href").slice(1));
  }, true);

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented) return;
    var link = tabLink(event);
    if (!link) return;
    place(link.getAttribute("href").slice(1));
  });

  var queued = false;
  var observer = new MutationObserver(function () {
    searched = false;
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      var bar = document.querySelector("[data-section-nav]");
      searched = true;
      if (bar !== bound) {
        bound = bar;
        laid = false;
      }
      if (bar) watchBox(bar);
      if (tryHash()) return;
      if (!bar || laid || pinned || Date.now() < holdUntil) return;
      read();
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  var startHash = location.hash.charAt(0) === "#" ? location.hash.slice(1) : "";
  if (KNOWN[startHash]) {
    hashLock = true;
    mark(startHash);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (tryHash()) return;
    if (!hashLock) read();
  });
  window.addEventListener("load", function () {
    if (tryHash()) return;
    if (pinned || Date.now() < holdUntil) return;
    if (hashLock) return;
    read();
  });
  var attempts = 0;
  function retryHash() {
    if (!hashLock) return;
    if (tryHash()) return;
    if (attempts < 30) {
      attempts += 1;
      setTimeout(retryHash, 100);
    }
  }
  retryHash();
})();
`;
