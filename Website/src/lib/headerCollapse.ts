/** Where a scroll area is: how far down, how tall its visible box is, and how tall its content is. */
export interface ScrollReading {
  top: number;
  height: number;
  scrollHeight: number;
}

/** Whether the header's first row is folded, and the point the reader last turned at. */
export interface HeaderState {
  collapsed: boolean;
  /** The scroll position the current run of scrolling started from. */
  turn: number;
  /** The visible height of the last reading, to tell a resize from a scroll. */
  height: number;
}

interface CollapseOptions {
  /** The height of the row that folds. Above this, the row is always open. */
  rowHeight: number;
  /** How far the reader must scroll one way before the row folds or opens. */
  threshold?: number;
}

/** Within this many pixels of the end counts as the bottom. */
const BOTTOM_SLACK = 2;

export function initialHeaderState(reading: ScrollReading, rowHeight = Number.POSITIVE_INFINITY): HeaderState {
  // A section link opens the page already scrolled. The listener is not attached yet, so the row starts folded.
  return { collapsed: reading.top > rowHeight, turn: reading.top, height: reading.height };
}

/** After the scroll area changed height: the fold stays, and the next run of scrolling starts here. */
export function resizedHeaderState(state: HeaderState, reading: ScrollReading): HeaderState {
  return { collapsed: state.collapsed, turn: reading.top, height: reading.height };
}

/**
 * Folds the row after a scroll down and opens it after a scroll up, each once
 * the reader has gone `threshold` pixels that way. Near the top it is always
 * open. At the bottom it stays as it is, so the bounce at the end does not
 * open it. A reading taken after the scroll area changed height (the fold
 * itself resizes it, and the browser may then pull the position back) only
 * moves the turn point, so the fold never undoes itself.
 */
export function nextHeaderState(state: HeaderState, reading: ScrollReading, { rowHeight, threshold = 12 }: CollapseOptions): HeaderState {
  const { top, height, scrollHeight } = reading;
  if (height !== state.height) return resizedHeaderState(state, reading);
  if (top <= rowHeight) return state.collapsed || state.turn !== top ? { collapsed: false, turn: top, height } : state;
  const atBottom = top + height >= scrollHeight - BOTTOM_SLACK;
  if (state.collapsed) {
    if (top > state.turn) return { ...state, turn: top };
    if (state.turn - top >= threshold && !atBottom) return { collapsed: false, turn: top, height };
    return state;
  }
  if (top < state.turn) return { ...state, turn: top };
  if (top - state.turn >= threshold) return { collapsed: true, turn: top, height };
  return state;
}
