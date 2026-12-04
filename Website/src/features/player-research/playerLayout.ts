import { PAGE_RIGHT_EDGE } from "@/components/shell/PageColumn";
import { cn } from "@/lib/cn";

/*
 * The player page's frame, shared by the page and its loading skeleton.
 * Not a client module, so a server component reads the strings themselves.
 *
 * The page has its own layout (roster, pinned header, scrolling modules), so
 * it cannot sit in PageColumn. Its right edge meets the other pages' all the
 * same. On narrower screens that comes from PAGE_RIGHT_EDGE, PageColumn's own
 * right padding. On wide ones it comes from the caps below: PageColumn is 80rem
 * wide after 2.5rem of padding, and from that come off the 15rem roster and the
 * header's or modules' own left padding.
 */

/** The roster column on wide screens, in panel shade. Callers decide when it shows. */
export const ROSTER_COLUMN = "w-60 shrink-0 flex-col bg-panel";

/**
 * The header band, in card shade one step up from the roster and filter panels beside it, so the three do not merge.
 * It runs to the edge of the screen while nothing is docked. Beside the docked side panel it stops one card gap
 * short and rounds its free corner: the panel is a card of the same shade, and the two would merge if they met.
 */
export const HEADER_BAND =
  "shrink-0 bg-card px-4 pt-3.5 sm:px-6 lg:pr-10 xl:[html[data-panel]_&]:mr-5 xl:[html[data-panel]_&]:rounded-br-2xl xl:[html[data-panel]_&]:pr-5";

/** The header's cap on wide screens, after its 1.5rem left padding. */
export const HEADER_WIDTH = "lg:max-w-[66rem]";

/** The modules' side padding under the header. */
export const MODULES_AREA = cn("px-3 sm:px-5", PAGE_RIGHT_EDGE);

/** The modules' cap on wide screens, after their 1.25rem left padding. */
export const MODULES_WIDTH = "lg:max-w-[66.25rem]";
