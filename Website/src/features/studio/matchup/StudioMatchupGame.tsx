"use client";

import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { GameMock } from "../mockups/widgets/GameMock";
import { useStudioMatchupReplay } from "../studioParams";
import { MatchupSection } from "./MatchupSection";

/** The opened NBA final as a replay of the saved tape. */
export function StudioMatchupGame({ live }: { live: MockupLive | null }) {
  const replay = useStudioMatchupReplay();
  return (
    <MatchupSection section="game" besideTitle={<span className="text-caption text-fg-muted">Replay of the saved tape</span>}>
      <GameMock
        row={live ?? undefined}
        headshotKey={null}
        state={{
          play: replay.play,
          shots: replay.shots,
          boxOther: replay.boxOther,
          onPlay: replay.setPlay,
          onShots: replay.setShots,
          onBoxOther: replay.setBoxOther,
        }}
      />
    </MatchupSection>
  );
}
