import { playheadOrder, playsThrough, type MockupLive, type PeriodKind } from "./mockupLive";
import { possessionAfterBoard, possessionAt, type PossessionSide } from "./livePossession";

/** The playhead clock and who has the ball, for the headline score. */
export interface LiveHeader {
  clock: string | null;
  period: number | null;
  kind: PeriodKind;
  possession: PossessionSide | null;
}

/** Clock and possession as of the playhead. Null when the tape has no plays. */
export function liveHeader(live: MockupLive | null | undefined, play: number | null): LiveHeader | null {
  if (!live?.plays || !live.game) return null;
  const head = playheadOrder(live.plays, play);
  const current = playsThrough(live.plays, head).at(-1);
  return {
    clock: current?.clock ?? null,
    period: current?.period ?? null,
    kind: live.periods,
    possession:
      live.status === "live" && play === null
        ? possessionAfterBoard(live.plays, live.score, live.game.away.abbr, live.game.home.abbr)
        : possessionAt(live.plays, head, live.game.away.abbr, live.game.home.abbr),
  };
}
