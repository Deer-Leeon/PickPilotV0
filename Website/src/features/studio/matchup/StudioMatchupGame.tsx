"use client";

import { useEffect } from "react";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { GameMock } from "../mockups/widgets/GameMock";
import { StudioLiveMark } from "../shared/StudioLiveMark";
import { useStudioMatchupReplay } from "../studioParams";
import { MatchupSection } from "./MatchupSection";

/** The opened NBA live or final as the saved tape. */
export function StudioMatchupGame({ live }: { live: MockupLive | null }) {
  const { play, setPlay, shots, result, boxOther, setShots, setResult, setBoxOther } = useStudioMatchupReplay();
  const liveGame = live?.status === "live";
  const beside = liveGame ? "As of the last saved play" : "Replay of the saved tape";
  useEffect(() => {
    if (liveGame && play !== null) setPlay(null);
  }, [liveGame, play, setPlay]);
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
        scoreMeta={live?.status !== "live"}
        state={{
          play: liveGame ? null : play,
          shots,
          result,
          boxOther,
          onPlay: liveGame ? () => undefined : setPlay,
          onShots: setShots,
          onResult: setResult,
          onBoxOther: setBoxOther,
        }}
      />
    </MatchupSection>
  );
}
