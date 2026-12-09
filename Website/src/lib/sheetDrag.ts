/** How far a sheet may be pulled up past its resting place, in px. */
export const PULL_UP = 16;
/** A drag this far down always closes the sheet, in px, however tall it is. */
const CLOSE_DISTANCE = 120;
/** Or this share of the sheet's height, if that is less. */
const CLOSE_SHARE = 0.3;
/** A flick down at this speed closes it from any distance, in px per ms. */
const CLOSE_SPEED = 0.5;

/**
 * Where the sheet sits for a finger `dy` pixels below where it started: down
 * it follows the finger, up it gives a little and stops at `PULL_UP`.
 */
export function dragOffset(dy: number): number {
  if (dy >= 0) return dy;
  return -PULL_UP * (1 - Math.exp(dy / (PULL_UP * 2)));
}

export interface DragRelease {
  /** How far down the sheet was let go, in px. */
  offset: number;
  /** Its speed when let go, in px per ms; positive is down. */
  velocity: number;
  /** The sheet's height, in px. */
  height: number;
}

/** Whether a sheet let go after a drag closes or goes back up. */
export function releaseAction({ offset, velocity, height }: DragRelease): "close" | "stay" {
  if (offset <= 0) return "stay";
  if (velocity >= CLOSE_SPEED) return "close";
  return offset >= Math.min(CLOSE_DISTANCE, height * CLOSE_SHARE) ? "close" : "stay";
}
