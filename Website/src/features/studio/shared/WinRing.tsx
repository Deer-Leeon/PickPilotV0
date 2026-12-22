import { SplitRing } from "./ring/SplitRing";

/**
 * Two clubs' shares of one ring. Home runs clockwise from the top, so its arc
 * sits on the right and the away arc on the left, each beside its club.
 * The centre holds one figure and what it is, unless both are left out.
 */
export function WinRing({
  awayShare,
  homeShare,
  awayColor,
  homeColor,
  figure,
  caption,
  label,
}: {
  awayShare: number;
  homeShare: number;
  /** Chart colours: the ring is hand-drawn, so team hues are allowed here. */
  awayColor: string;
  homeColor: string;
  figure?: string;
  caption?: string;
  label: string;
}) {
  return (
    <SplitRing
      parts={[
        { id: "home", share: homeShare, color: homeColor },
        { id: "away", share: awayShare, color: awayColor },
      ]}
      figure={figure}
      caption={caption}
      label={label}
    />
  );
}
