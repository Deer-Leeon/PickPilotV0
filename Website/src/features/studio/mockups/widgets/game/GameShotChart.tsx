"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { homeFloor } from "@/lib/research/studio/courtFloor";
import type { LiveScore, LiveShot, LiveShotZones, ShotView } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

const FLOOR = 470;
const COURT = "#12161F";
const ARC = "M 30 0 L 30 140 A 237.5 237.5 0 0 0 470 140 L 470 0";
const HASH_Y = [70, 80, 110, 140];

const VIEWS: { value: ShotView; label: string }[] = [
  { value: "him", label: "Him" },
  { value: "both", label: "Both" },
  { value: "makes", label: "Makes" },
];

type CourtLook = "court" | "home";

const LOOKS: { value: CourtLook; label: string }[] = [
  { value: "court", label: "Court" },
  { value: "home", label: "Home" },
];

/** ESPN spots are feet, already folded onto one half, with the baseline at y = 0. */
function courtPoint(x: number, y: number): { x: number; y: number } {
  let cx = x;
  let cy = y;
  if (cy > 47) {
    cx = 50 - cx;
    cy = 94 - cy;
  }
  return {
    x: Math.min(50, Math.max(0, cx)) * 10,
    y: Math.min(47, Math.max(0, cy)) * 10,
  };
}

function pair(zone: { made: number; attempted: number }): string {
  return `${zone.made}-${zone.attempted}`;
}

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

function periodText(final: boolean, period: string | null, clock: string | null): string {
  if (final) return "Final";
  if (!clock) return "Live";
  return period ? `${period} ${clock}` : clock;
}

/** Makes and misses up to the playhead. Both clubs attack the same hoop. */
export function GameShotChart({
  shots,
  zones,
  view,
  fallback,
  spotsSaved = true,
  score,
  away,
  home,
  period,
  clock,
  final,
  homeColor,
  onView,
  onPick,
}: {
  shots: readonly LiveShot[];
  zones: LiveShotZones;
  view: ShotView;
  fallback: boolean;
  spotsSaved?: boolean;
  score: LiveScore;
  away: string;
  home: string;
  period: string | null;
  clock: string | null;
  final: boolean;
  homeColor: string;
  onView: (view: ShotView) => void;
  onPick: (order: number) => void;
}) {
  const [look, setLook] = useState<CourtLook>("court");
  const drawn = [...shots].sort((a, b) => Number(a.current) - Number(b.current));
  const courtOn = spotsSaved && shots.length > 0;
  const floor = look === "home" ? homeFloor(homeColor) : COURT;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={fieldLabel}>Shot chart</p>
        <div className="flex flex-wrap items-center gap-2">
          {courtOn ? (
            <SegmentedControl label="Court look" font="sans" value={look} onChange={setLook} options={LOOKS} size="sm" />
          ) : null}
          <SegmentedControl label="Shot view" font="sans" value={view} onChange={onView} options={VIEWS} />
        </div>
      </div>
      {fallback && spotsSaved ? <p className="mt-2 text-caption text-fg-muted">He has no shots on this tape. Both clubs are drawn.</p> : null}
      {!spotsSaved ? (
        <p className="mt-2 text-body text-fg-muted">The spots were not saved.</p>
      ) : shots.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">No shots with a spot on the floor yet.</p>
      ) : (
        <div className="mt-2 rounded-xl bg-inset p-2">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 px-1">
            <p className="text-label font-medium tabular-nums text-fg">
              {away} {shown(score.away)}–{shown(score.home)} {home}
            </p>
            <p className="text-caption tabular-nums text-fg-muted">{periodText(final, period, clock)}</p>
          </div>
          <svg viewBox={`0 0 500 ${FLOOR}`} className="mx-auto aspect-[500/470] w-full max-w-[28rem]" role="img" aria-label="Shot chart">
            <rect width="500" height={FLOOR} fill={floor} />
            <CourtLines />
            {drawn.map((shot) => {
              const point = courtPoint(shot.x, shot.y);
              const r = shot.current ? 8 : 4.5;
              return (
                <circle
                  key={shot.order}
                  cx={point.x}
                  cy={point.y}
                  r={r}
                  fill={shot.made ? "#34d399" : "none"}
                  stroke={shot.current ? "#f8fafc" : shot.made ? "#34d399" : "#f87171"}
                  strokeWidth={shot.made ? 0 : 2}
                  className="cursor-pointer"
                  onClick={() => onPick(shot.order)}
                >
                  <title>{shot.made ? "Make" : "Miss"}</title>
                </circle>
              );
            })}
          </svg>
        </div>
      )}
      {spotsSaved ? (
        <dl className="mt-2 grid grid-cols-3 gap-2">
          <Zone label="Paint" value={pair(zones.paint)} />
          <Zone label="Mid" value={pair(zones.mid)} />
          <Zone label="Threes" value={pair(zones.three)} />
        </dl>
      ) : null}
    </div>
  );
}

function Zone({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-raised px-2 py-1.5">
      <dt className={fieldLabel}>{label}</dt>
      <dd data-fit className="text-label tabular-nums text-fg">
        {value}
      </dd>
    </div>
  );
}

function CourtLines() {
  return (
    <g pointerEvents="none" fill="none" stroke="#f8fafc">
      <g strokeWidth="2.5">
        <rect width="500" height={FLOOR} />
        <path d={ARC} />
      </g>
      <g strokeWidth="2">
        <path d="M 170 0 H 330 V 190 H 170 Z" />
        <path d="M 190 190 A 60 60 0 0 1 310 190" />
        <path d="M 190 190 A 60 60 0 0 0 310 190" strokeDasharray="6 6" />
        <path d="M 210 52.5 A 40 40 0 0 0 290 52.5" />
        <line x1="220" y1="40" x2="280" y2="40" />
        <circle cx="250" cy="52.5" r="7.5" />
        <line x1="0" y1={FLOOR} x2="500" y2={FLOOR} />
        {HASH_Y.map((y) => (
          <g key={y}>
            <line x1="170" y1={y} x2="178" y2={y} />
            <line x1="330" y1={y} x2="322" y2={y} />
          </g>
        ))}
      </g>
    </g>
  );
}
