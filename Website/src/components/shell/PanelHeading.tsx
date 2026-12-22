import { pickCount, SLIP_TITLE, slipTitle } from "@/features/slip/slipCopy";

const STAND_OUTS = "Stand Outs";
/** The line under the Stand Outs title. */
export const STAND_OUTS_HINT = "Select one to see it on the page";

/** What screen readers call the open panel. */
export function panelTitle(slip: boolean, count: number): string {
  return slip ? slipTitle(count) : STAND_OUTS;
}

interface PanelHeadingProps {
  /** The slip is open, rather than Stand Outs. */
  slip: boolean;
  /** Picks on the slip. */
  count: number;
  /** The title's face. */
  titleClassName: string;
  /** The line under the Stand Outs title. */
  hintClassName: string;
  /** Matchup's overview sits under the title, so that card leaves the hint off. */
  hint?: boolean;
}

/** The side panel's title row: the slip with its pick count, or Stand Outs with a hint. */
export function PanelHeading({ slip, count, titleClassName, hintClassName, hint = true }: PanelHeadingProps) {
  if (slip) {
    return (
      <h2 className={titleClassName}>
        {SLIP_TITLE} <span className="text-fg-muted">· {pickCount(count)}</span>
      </h2>
    );
  }
  return (
    <>
      <h2 className={titleClassName}>{STAND_OUTS}</h2>
      {hint ? <p className={hintClassName}>{STAND_OUTS_HINT}</p> : null}
    </>
  );
}
