"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import type { Team } from "@/data/types";
import { useStarted } from "@/hooks/useStarted";
import { filterPlayLog, playMatchesView, type PlayLogKind } from "@/lib/research/studio/playLogSearch";
import type { LivePlay, ShotView } from "@/lib/research/studio/mockupLive";
import { StudioSearchField } from "../../../shared/StudioSearchField";
import { fieldLabel } from "../../../shared/styles";
import { GamePlayRow } from "./GamePlayRow";

/** Plays in the first HTML, several screens of them. The rest follow once the page has started. */
const FIRST_PLAYS = 40;

const KINDS: { value: PlayLogKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "makes", label: "Makes" },
  { value: "misses", label: "Misses" },
  { value: "scoring", label: "Scoring" },
  { value: "rebounds", label: "Rebounds" },
];

function clubLabel(view: ShotView, away: string, home: string, playerName: string): string | null {
  if (view === "away") return away;
  if (view === "home") return home;
  if (view === "him") return playerName || "Him";
  return null;
}

function emptyText(kind: PlayLogKind, query: string, club: string | null): string {
  if (query.trim()) return "No plays match that search.";
  const who = club ? `${club} ` : "";
  if (kind === "makes") return `No ${who}makes yet.`;
  if (kind === "misses") return `No ${who}misses yet.`;
  if (kind === "scoring") return `No ${who}scoring plays yet.`;
  if (kind === "rebounds") return `No ${who}rebounds yet.`;
  return club ? `No ${club} plays yet.` : "No plays yet.";
}

/** Every play up to the playhead, newest first. The shot-chart club, kind and search can narrow the list. The column fills the shot chart and the zones beside it. */
export function GameLastScores({
  all,
  away,
  home,
  view,
  playerName,
  playhead,
  focus,
  live = false,
  onPick,
}: {
  all: readonly LivePlay[];
  away: Team;
  home: Team;
  view: ShotView;
  playerName: string;
  playhead: number | null;
  /** The shot being read. On a final the list scrolls to that play. */
  focus: number | null;
  /** A live game keeps the newest plays in view while a highlight stays. */
  live?: boolean;
  onPick: (order: number) => void;
}) {
  const [kind, setKind] = useState<PlayLogKind>("all");
  const [query, setQuery] = useState("");
  const started = useStarted();
  const list = useRef<HTMLOListElement>(null);
  const mark = focus ?? playhead;
  const clubs = { away: away.abbr, home: home.abbr };
  const club = clubLabel(view, away.abbr, home.abbr, playerName);
  const plays = filterPlayLog(
    all.filter((play) => playMatchesView(play, view, playerName, clubs)),
    kind,
    query,
  );
  useEffect(() => {
    if (live || focus === null) return;
    list.current?.querySelector(`[data-play="${focus}"]`)?.scrollIntoView({ block: "nearest" });
  }, [focus, live, started]);
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden @3xl:absolute @3xl:inset-0">
      <div className="flex flex-col gap-2">
        <p className={fieldLabel}>{club ? `${club} plays` : "All plays"}</p>
        <StudioSearchField value={query} onChange={setQuery} label="Player, team, or play" />
        <SideScroller className="w-full min-w-0">
          <SegmentedControl label="Play kind" font="sans" value={kind} onChange={setKind} options={KINDS} />
        </SideScroller>
      </div>
      {plays.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">{emptyText(kind, query, club)}</p>
      ) : (
        <ol ref={list} className="mt-2 flex min-h-0 flex-1 flex-col gap-1 @3xl:overflow-y-auto">
          {(started ? plays : plays.slice(0, FIRST_PLAYS)).map((play) => (
            <li key={play.order}>
              <GamePlayRow play={play} away={away} home={home} selected={play.order === mark} onPick={onPick} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
