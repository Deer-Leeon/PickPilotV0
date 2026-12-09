/** The parts of a click that decide whether it opens a link in this tab. */
export interface LinkClick {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** The parts of the link that was clicked. */
export interface ClickedLink {
  href: string;
  target: string;
  download: boolean;
}

/** A page's place: its path and query, without the hash. */
export function pagePlace(url: Pick<URL, "pathname" | "search">): string {
  return `${url.pathname}${url.search}`;
}

/**
 * Where a click on a link is about to take this tab, or null when it will not
 * load another page here: a new tab or window, a download, another site, or
 * the same page (a jump to a section on it).
 */
export function navigationTarget(click: LinkClick, link: ClickedLink, current: Pick<URL, "origin" | "pathname" | "search">): string | null {
  if (click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null;
  if (link.download || (link.target !== "" && link.target !== "_self")) return null;
  let next: URL;
  try {
    next = new URL(link.href, current.origin);
  } catch {
    return null;
  }
  if (next.origin !== current.origin) return null;
  const place = pagePlace(next);
  return place === pagePlace(current) ? null : place;
}

/** How long a page may take before the wait is given up on, so a failed load never leaves the line running. */
export const PENDING_TIMEOUT_MS = 10_000;

/** How long a wait runs before the progress line shows, so a quick page never flickers it. */
export const PROGRESS_DELAY_MS = 150;
