"use client";

import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { GameMock } from "../mockups/widgets/GameMock";
import { StudioLiveMark } from "../shared/StudioLiveMark";
import { useStudioMatchupReplay } from "../studioParams";
import { MatchupSection } from "./MatchupSection";

/** The opened NBA live or final as the saved tape. */
export function StudioMatchupGame({ live }: { live: MockupLive | null }) {
  const replay = useStudioMatchupReplay();
  const liveGame = live?.status === "live";
  const beside = liveGame ? "As of the last saved play" : "Replay of the saved tape";
  return (
    <MatchupSection
      section="game"
      besideTitle={
        <span className="flex flex-wrap items-center gap-2">
          {liveGame ? <StudioLiveMark /> : null}
          <span className="text-caption text-fg-muted">{beside}</span>
        </span>
      }
    >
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
