"use client";

import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { shotPct, type LivePlay, type LiveScore, type LiveShot, type LiveShotZones, type ShotResultView, type ShotView } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";
import { GameCourt } from "./GameCourt";
import { GameShotMark } from "./GameShotMark";

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

function periodText(final: boolean, period: string | null, clock: string | null): string {
  if (final) return "Final";
  if (!clock) return "Live";
  return period ? `${period} ${clock}` : clock;
}

function teamViews(him: boolean, away: string, home: string): { value: ShotView; label: string }[] {
  return [
    ...(him ? [{ value: "him" as const, label: "Him" }] : []),
    { value: "both", label: "Both" },
    { value: "away", label: away },
    { value: "home", label: home },
  ];
}

const RESULTS: { value: ShotResultView; label: string }[] = [
  { value: "all", label: "All" },
  { value: "makes", label: "Makes" },
  { value: "misses", label: "Misses" },
];

function emptyText(view: ShotView, result: ShotResultView, away: string, home: string): string {
  const club = view === "away" ? `${away} ` : view === "home" ? `${home} ` : "";
  if (result === "makes") return `No ${club}makes with a spot on the floor yet.`;
  if (result === "misses") return `No ${club}misses with a spot on the floor yet.`;
  if (view === "him") return "He has no shots with a spot on the floor yet.";
  if (club) return `${club.trim()} has no shots with a spot on the floor yet.`;
  return "No shots with a spot on the floor yet.";
}

function zoneShots(zone: { made: number; attempted: number }): string {
  if (zone.attempted === 0) return "No shots";
  return `${zone.made} of ${zone.attempted}`;
}

function zonePct(zone: { made: number; attempted: number }): string | null {
  const pct = shotPct(zone.made, zone.attempted);
  return pct === null ? null : `${Math.round(pct * 100)}%`;
}

/** Makes and misses up to the playhead. Both clubs attack the same hoop. Choosing a shot keeps every dot on the floor. */
export function GameShotChart({
  shots,
  zones,
  view,
  result,
  fallback,
  him,
  spotsSaved = true,
  score,
  away,
  home,
  period,
  clock,
  final,
  selected,
  selectedPlay,
  onView,
  onResult,
  onSelect,
}: {
  shots: readonly LiveShot[];
  zones: LiveShotZones;
  view: ShotView;
  result: ShotResultView;
  fallback: boolean;
  him: boolean;
  spotsSaved?: boolean;
  score: LiveScore;
  away: string;
  home: string;
  period: string | null;
  clock: string | null;
  final: boolean;
  selected: number | null;
  selectedPlay: LivePlay | null;
  onView: (view: ShotView) => void;
  onResult: (result: ShotResultView) => void;
  onSelect: (order: number) => void;
}) {
  const chosen = shots.find((shot) => shot.order === selected) ?? null;
  return (
    <div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={fieldLabel}>Shot chart</p>
          <SegmentedControl label="Shot club" font="sans" value={view} onChange={onView} options={teamViews(him, away, home)} />
        </div>
        <div className="flex justify-end">
          <SegmentedControl label="Shot result" font="sans" value={result} onChange={onResult} options={RESULTS} />
        </div>
      </div>
      {fallback && spotsSaved ? <p className="mt-2 text-caption text-fg-muted">He has no shots on this tape. Both clubs are drawn.</p> : null}
      {!spotsSaved ? (
        <p className="mt-2 text-body text-fg-muted">The spots were not saved.</p>
      ) : shots.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">{emptyText(view, result, away, home)}</p>
      ) : (
        <div className="mt-2 rounded-xl bg-inset p-2">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 px-1">
            <p className="text-label font-medium tabular-nums text-fg">
              {away} {shown(score.away)}–{shown(score.home)} {home}
            </p>
            <p className="text-caption tabular-nums text-fg-muted">{periodText(final, period, clock)}</p>
          </div>
          <GameCourt shots={shots} selected={selected} selectedPlay={selectedPlay} onSelect={onSelect} />
          <div className="mt-2 flex flex-wrap items-center gap-3 px-1">
            <p className="flex items-center gap-1.5 text-caption text-fg-muted">
              <GameShotMark result="make" />
              Make
            </p>
            <p className="flex items-center gap-1.5 text-caption text-fg-muted">
              <GameShotMark result="miss" />
              Miss
            </p>
          </div>
          {chosen && selectedPlay ? (
            <p className="mt-2 px-1 text-body text-fg">
              <span className="font-medium tabular-nums">{selectedPlay.clock ?? "—"}</span>
              {" · "}
              {selectedPlay.team ?? chosen.team ?? "—"}
              {" · "}
              {selectedPlay.text}
            </p>
          ) : (
            <p className="mt-2 px-1 text-caption text-fg-muted">Choose a shot to read that play.</p>
          )}
        </div>
      )}
      {spotsSaved ? (
        <dl className="mt-2 grid grid-cols-3 gap-2">
          <Zone label="Paint" zone={zones.paint} />
          <Zone label="Mid-range" zone={zones.mid} />
          <Zone label="Threes" zone={zones.three} />
        </dl>
      ) : null}
    </div>
  );
}

function Zone({ label, zone }: { label: string; zone: { made: number; attempted: number } }) {
  const pct = zonePct(zone);
  const rate = shotPct(zone.made, zone.attempted);
  return (
    <div className="rounded-lg bg-raised px-2 py-1.5">
      <dt className={fieldLabel}>{label}</dt>
      <dd data-fit className="text-label tabular-nums text-fg">
        {zoneShots(zone)}
      </dd>
      {rate === null ? null : (
        <div className="mt-1 h-1 rounded-full bg-inset">
          <div className="h-1 rounded-full bg-good-fg" style={{ width: `${Math.round(rate * 100)}%` }} />
        </div>
      )}
      {pct ? <p className="mt-0.5 text-caption tabular-nums text-fg-muted">{pct} made</p> : null}
    </div>
  );
}
