import type { GameCount, LogFilterChoice, SeasonScope } from "@/lib/research/logFilters";

type TrackedInput = HTMLInputElement & { _valueTracker?: { setValue: (value: string) => void } };

/**
 * React only hears a later click when its record matches the box. Checking one
 * radio clears its siblings without updating that record, so the next press on
 * the one that was on would do nothing.
 */
function remember(node: HTMLInputElement) {
  (node as TrackedInput)._valueTracker?.setValue(node.checked ? "true" : "false");
}

function rememberGroup(node: HTMLInputElement) {
  if (!node.name) {
    remember(node);
    return;
  }
  document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(node.name)}"]`).forEach(remember);
}

function checkRadios(attr: string, value: string) {
  if (typeof document === "undefined") return;
  document.querySelectorAll<HTMLInputElement>(`input[${attr}="${value}"]`).forEach((node) => {
    node.checked = true;
    rememberGroup(node);
  });
}

/** Every copy of these chips, including the drawer's hidden desktop copy, shows this set. */
export function reflectChips(chips: readonly string[]) {
  if (typeof document === "undefined") return;
  const on = new Set(chips);
  document.querySelectorAll<HTMLInputElement>("input[data-chip]").forEach((node) => {
    node.checked = on.has(node.dataset.chip ?? "");
    remember(node);
  });
}

export function reflectScope(scope: SeasonScope) {
  checkRadios("data-scope", scope);
}

export function reflectCount(count: GameCount) {
  const value = count === 10 || count === 20 || count === "all" ? String(count) : "custom";
  checkRadios("data-count", value);
}

/** The season, the game count, and the chips, written onto the controls that draw the chart. */
export function reflectChoice(choice: LogFilterChoice) {
  reflectScope(choice.scope);
  reflectCount(choice.count);
  reflectChips(choice.chips);
}

/** The sample window under the chart. Null shows the custom count. */
export function reflectWindow(windowId: string | null) {
  if (typeof document === "undefined") return;
  const selector = windowId ? `input[data-window="${windowId}"]` : "input[data-window-custom]";
  document.querySelectorAll<HTMLInputElement>(selector).forEach((node) => {
    node.checked = true;
    rememberGroup(node);
  });
}
