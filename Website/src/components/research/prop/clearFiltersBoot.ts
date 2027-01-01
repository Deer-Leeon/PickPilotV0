/**
 * Clears the chart filters from the click itself, before React. The season,
 * the game count and the chips are real controls, so a press that never
 * reaches a React handler still turns them off and shows the last 10 games.
 */
export const CLEAR_FILTERS_SCRIPT = `(function () {
  if (window.__clearFiltersBoot) return;
  window.__clearFiltersBoot = 1;
  function remember(node) {
    var tracker = node._valueTracker;
    if (tracker) tracker.setValue(node.checked ? "true" : "false");
  }
  function check(selector) {
    document.querySelectorAll(selector).forEach(function (node) {
      node.checked = true;
      if (!node.name) {
        remember(node);
        return;
      }
      document.querySelectorAll('input[type="radio"][name="' + CSS.escape(node.name) + '"]').forEach(remember);
    });
  }
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest || !target.closest("[data-clear-filters]")) return;
    document.querySelectorAll("input[data-chip]").forEach(function (node) {
      node.checked = false;
      remember(node);
    });
    document.querySelectorAll("input[data-teammate-any]").forEach(function (node) {
      node.checked = true;
      remember(node);
    });
    document.querySelectorAll('[aria-label="Search filters"]').forEach(function (node) {
      node.value = "";
    });
    document.querySelectorAll("input[data-season]").forEach(function (node) {
      node.checked = node.getAttribute("data-season") === "2026";
      remember(node);
    });
    check('input[data-count="10"]');
    check('input[data-window="l10"]');
    var url = new URL(location.href);
    if (!url.searchParams.has("filters") && !url.searchParams.has("window")) return;
    url.searchParams.delete("filters");
    url.searchParams.delete("window");
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  }, true);
})();
`;
