/**
 * Whether to ask Storage for the manifest before answering: when the held one
 * is old, or is behind what this reader has already seen. A question put after
 * the reader arrived has the newest answer there is, so it is not put again.
 */
export function manifestDue({ now, arrived, freshUntil, downUntil, askedAt, held, seen }: {
  now: number;
  arrived: number;
  freshUntil: number;
  downUntil: number;
  askedAt: number;
  held: number;
  seen: number;
}): boolean {
  if (now < downUntil) return false;
  if (now >= freshUntil) return true;
  return held < seen && askedAt < arrived;
}
