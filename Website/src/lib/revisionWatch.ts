/** How often an open page asks for the newest revision. */
export const REVISION_CHECK_MS = 15_000;

/** A server can hold the last manifest for a few seconds. One more look after that catches it. */
export const REVISION_FOLLOW_UP_MS = 4_000;

/** Tells whichever server answers next what this browser has seen, so none answers with older data. */
export const REVISION_COOKIE = "pp-revision";

/** The cookie to write. It outlives the few seconds servers can differ, and no more. */
export function revisionCookie(revision: number): string {
  return `${REVISION_COOKIE}=${revision}; path=/; max-age=120; samesite=lax`;
}

export interface RevisionWatch {
  check: () => Promise<void>;
  stop: () => void;
}

/**
 * Asks for the newest revision while the page is visible, and refreshes once
 * when it is ahead of the page. If that refresh came back with the old data,
 * the follow-up look and then each later check ask again.
 */
export function watchRevision({
  read,
  loaded,
  visible,
  refresh,
}: {
  /** The newest published revision, or null when it could not be read. */
  read: () => Promise<number | null>;
  /** The revision on screen. */
  loaded: () => number;
  visible: () => boolean;
  /** Load the page again, at this revision or later. */
  refresh: (newest: number) => void;
}): RevisionWatch {
  let stopped = false;
  let asking = false;
  let followedUp = 0;
  let followUp: ReturnType<typeof setTimeout> | undefined;

  const check = async () => {
    if (stopped || asking || !visible()) return;
    asking = true;
    const newest = await read().finally(() => {
      asking = false;
    });
    if (stopped || newest === null || newest <= loaded()) return;
    refresh(newest);
    if (followedUp === newest) return;
    followedUp = newest;
    clearTimeout(followUp);
    followUp = setTimeout(() => void check(), REVISION_FOLLOW_UP_MS);
  };

  const timer = setInterval(() => void check(), REVISION_CHECK_MS);
  return {
    check,
    stop: () => {
      stopped = true;
      clearInterval(timer);
      clearTimeout(followUp);
    },
  };
}
