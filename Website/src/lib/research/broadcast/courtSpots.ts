/** The drawn court's shape: 940 by 500. */
export const COURT_ASPECT = 500 / 940;

export type CourtSide = "away" | "home";

/** A starter's place on the court, as fractions of its width and height. */
export interface CourtSpot {
  x: number;
  y: number;
}

/** PG, SG, SF, PF, C on the away half. The home half mirrors it. */
const AWAY_SPOTS: readonly CourtSpot[] = [
  { x: 0.38, y: 0.5 },
  { x: 0.28, y: 0.2 },
  { x: 0.28, y: 0.8 },
  { x: 0.14, y: 0.35 },
  { x: 0.14, y: 0.65 },
];

export const COURT_SPOTS: Record<CourtSide, readonly CourtSpot[]> = {
  away: AWAY_SPOTS,
  home: AWAY_SPOTS.map((spot) => ({ x: 1 - spot.x, y: spot.y })),
};

export type CourtTokenSizeId = "compact" | "medium" | "full";

/**
 * How much room a token takes around its spot, in pixels: the avatar, the
 * chips hanging off its corners, and the name label under it. Each size
 * applies from its court width up. The token's classes in
 * `CourtLineupTokens` draw these same sizes at the same container widths
 * (`@md` is 448px, `@2xl` 672px).
 */
export interface CourtTokenSize {
  id: CourtTokenSizeId;
  minWidth: number;
  avatar: number;
  /** How far the position chip reaches left of the avatar, and the grade chip right of it. */
  leftChip: number;
  rightChip: number;
  /** The name label's widest, zero when it is hidden. */
  nameWidth: number;
  /** How far the token reaches below the avatar: the name with the gap above it, or the chips' overhang. */
  below: number;
}

export const COURT_TOKEN_SIZES: readonly CourtTokenSize[] = [
  { id: "compact", minWidth: 0, avatar: 28, leftChip: 0, rightChip: 4, nameWidth: 0, below: 4 },
  { id: "medium", minWidth: 448, avatar: 36, leftChip: 4, rightChip: 8, nameWidth: 60, below: 20 },
  { id: "full", minWidth: 672, avatar: 44, leftChip: 4, rightChip: 8, nameWidth: 88, below: 26 },
];

/** The largest token size that fits a court this many pixels wide. */
export function courtTokenSize(width: number): CourtTokenSize {
  let chosen = COURT_TOKEN_SIZES[0]!;
  for (const size of COURT_TOKEN_SIZES) if (width >= size.minWidth) chosen = size;
  return chosen;
}

export interface CourtBox {
  side: CourtSide;
  index: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The room each of the ten starters takes on a court this many pixels wide. */
export function courtTokenBoxes(width: number, size: CourtTokenSize = courtTokenSize(width)): CourtBox[] {
  const height = width * COURT_ASPECT;
  const half = size.avatar / 2;
  return (["away", "home"] as const).flatMap((side) =>
    COURT_SPOTS[side].map((spot, index) => {
      const x = spot.x * width;
      const y = spot.y * height;
      return {
        side,
        index,
        left: x - Math.max(half + size.leftChip, size.nameWidth / 2),
        right: x + Math.max(half + size.rightChip, size.nameWidth / 2),
        top: y - half,
        bottom: y + half + size.below,
      };
    }),
  );
}

export function boxesOverlap(a: CourtBox, b: CourtBox): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
