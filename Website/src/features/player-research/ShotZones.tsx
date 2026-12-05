"use client";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { InsetRow } from "@/components/ui/InsetRow";
import type { ProfileScope, ShotZoneSplit } from "@/data/types";
import { READOUTS, ZONE_LABELS, ZONE_SHAPES } from "@/lib/research/courtGeometry";
import { isSoftMatchup, softZoneShare } from "@/lib/research/matchup";
import { ZONE_SHADE_ALPHA, zoneShade } from "@/lib/research/zoneShade";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { ScopeToggle } from "./ScopeToggle";
import { useProfileScope } from "./useProfileScope";

interface ShotZonesProps {
  zones: Record<ProfileScope, ShotZoneSplit[]>;
  opponentAbbr: string;
}

function CourtMap({ zones, opponentAbbr }: { zones: readonly ShotZoneSplit[]; opponentAbbr: string }) {
  const byZone = new Map(zones.map((split) => [split.zone, split]));
  const summary = zones
    .map((split) => `${ZONE_LABELS[split.zone].name}: ${split.share}% of shots, ${opponentAbbr} rank ${split.oppRank}`)
    .join("; ");

  return (
    <svg viewBox="0 0 500 420" role="img" aria-label={`Shot distribution by court zone. ${summary}`} className="h-auto w-full max-w-[460px] select-none font-mono">
      {/* The floor matches the card, so the court is drawn on it rather than cut out of it. */}
      <rect x={10} y={10} width={480} height={400} rx={8} className="fill-card" />
      {ZONE_SHAPES.map(({ zone, d }) => {
        const split = byZone.get(zone);
        if (!split) return null;
        const shade = zoneShade(split.oppRank);
        return (
          <path
            key={zone}
            d={d}
            fill={shade.fill}
            fillOpacity={ZONE_SHADE_ALPHA}
            stroke={shade.stroke}
            strokeWidth={zone === "rim" ? 2 : 1.5}
          />
        );
      })}
      <circle cx={250} cy={190} r={55} fill="none" stroke="#334155" strokeWidth={1.2} strokeDasharray="4,4" />
      <line x1={220} y1={32} x2={280} y2={32} stroke="#f8fafc" strokeWidth={3} />
      <circle cx={250} cy={43} r={10} fill="none" stroke="#f8fafc" strokeWidth={2.5} />

      {zones.map((split) => {
        const box = READOUTS[split.zone];
        const shade = zoneShade(split.oppRank);
        const soft = isSoftMatchup(split.oppRank);
        const short = ZONE_LABELS[split.zone].short;
        return (
          <g key={split.zone} transform={`translate(${box.x}, ${box.y})`}>
            {/* No outline on the readout: the rank text below carries the zone's shade. */}
            <rect x={-box.w / 2} y={-box.h / 2} width={box.w} height={box.h} rx={7} className="fill-raised" />
            {box.layout === "stacked" ? (
              <>
                <text y={-6} textAnchor="middle" className="fill-fg" fontSize={10.5} fontWeight={700}>
                  {split.share}%
                </text>
                <text y={6} textAnchor="middle" className="fill-fg-subtle" fontSize={8}>
                  {short}
                </text>
                <text y={17} textAnchor="middle" fill={shade.text} fontSize={8.5} fontWeight={700}>
                  #{split.oppRank}
                </text>
              </>
            ) : box.layout === "banner" ? (
              <>
                <text y={-3} textAnchor="middle" className="fill-fg" fontSize={12} fontWeight={700}>
                  {split.share}% of shots (above the break 3)
                </text>
                <text y={12} textAnchor="middle" fill={shade.text} fontSize={10} fontWeight={600}>
                  {opponentAbbr} defense rank: #{split.oppRank} ({soft ? "soft" : "tough"})
                </text>
              </>
            ) : (
              <>
                <text y={-2} textAnchor="middle" className="fill-fg" fontSize={10.5} fontWeight={700}>
                  {split.share}% shots
                </text>
                <text y={10.5} textAnchor="middle" fill={shade.text} fontSize={9} fontWeight={600}>
                  {short} · {opponentAbbr} #{split.oppRank}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Where the player shoots from, set against how tonight's opponent defends each zone.
 *
 * The card is a size container. The court and the zone list sit side by side
 * only where the card is wide enough for both, and the FG% shows only where the
 * zone's name still fits beside it. The screen's width does not say either.
 */
export function ShotZones({ zones, opponentAbbr }: ShotZonesProps) {
  const [scope, setScope] = useProfileScope("zone");
  const splits = zones[scope];
  const softShare = softZoneShare(splits);
  const ordered = [...splits].sort((a, b) => b.share - a.share);

  return (
    <Card className="@container p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-body font-bold text-fg">Half-court shot distribution &amp; {opponentAbbr} zone defense</h3>
          <Badge tone={softShare >= 50 ? "good" : "bad"} className="rounded-full px-2 py-1 text-caption">
            {softShare}% of shots in soft zones
          </Badge>
        </div>
        <ScopeToggle label="Shot zone sample" value={scope} onChange={setScope} />
      </div>

      <div className="grid grid-cols-1 items-center gap-5 @2xl:grid-cols-12">
        <div className="flex items-center justify-center @2xl:col-span-7">
          <CourtMap zones={splits} opponentAbbr={opponentAbbr} />
        </div>

        <ul className="space-y-2.5 @2xl:col-span-5">
          {ordered.map((split) => {
            const shade = zoneShade(split.oppRank);
            return (
              <InsetRow key={split.zone} layout="stack" density="regular" {...flashKey(standOutTargets.split("zone", split.zone))}>
                <div className="flex items-center justify-between gap-2 text-label">
                  <span className="min-w-0 wrap-break-word font-semibold text-fg">{ZONE_LABELS[split.zone].name}</span>
                  <div className="flex shrink-0 items-center gap-2 font-mono">
                    <span className="hidden text-caption text-fg-subtle @md:inline @2xl:hidden @4xl:inline">{split.fgPct.toFixed(1)}% FG</span>
                    <span className="font-bold text-fg">{split.share}%</span>
                    {/* The court's own paint, so a palette accent cannot turn a tough zone blue. */}
                    <span className="rounded px-2 py-0.5 font-mono text-caption font-bold" style={{ color: shade.text, backgroundColor: `${shade.fill}26` }}>
                      {opponentAbbr} #{split.oppRank}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, split.share * 2.1)}%`, backgroundColor: shade.fill }} />
                </div>
              </InsetRow>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
