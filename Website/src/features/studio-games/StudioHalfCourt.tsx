import type { ShotZoneId, ShotZoneSplit } from "@/data/types";
import { cn } from "@/lib/cn";
import { ZONE_LABELS, ZONE_SHAPES } from "@/lib/research/courtGeometry";
import { isSoftMatchup, isToughMatchup } from "@/lib/research/matchup";

type ZoneTone = "soft" | "tough" | "plain";

function zoneTone(rank: number): ZoneTone {
  if (isSoftMatchup(rank)) return "soft";
  if (isToughMatchup(rank)) return "tough";
  return "plain";
}

const ZONE_PAINT: Record<ZoneTone, { fill: string; opacity: number; stroke: string; text: string }> = {
  soft: { fill: "#34d399", opacity: 0.28, stroke: "#6ee7b7", text: "#6ee7b7" },
  tough: { fill: "#fb7185", opacity: 0.28, stroke: "#fda4af", text: "#fda4af" },
  plain: { fill: "#94a3b8", opacity: 0.12, stroke: "rgba(255,255,255,0.28)", text: "#d4d4d8" },
};

/** Open floor inside each zone, clear of the rim, the lane, and the arc. */
const LABEL_AT: Record<ShotZoneId, { x: number; y: number }> = {
  rim: { x: 250, y: 92 },
  paint: { x: 250, y: 152 },
  mid: { x: 123, y: 72 },
  lc3: { x: 43, y: 88 },
  rc3: { x: 457, y: 88 },
  atb3: { x: 250, y: 318 },
};

/** Dark half-court. Zone share and the opponent rank are the stored splits. */
export function StudioHalfCourt({ zones, opponent, className }: { zones: readonly ShotZoneSplit[]; opponent: string; className?: string }) {
  const byZone = new Map(zones.map((zone) => [zone.zone, zone]));
  const summary = zones.map((zone) => `${ZONE_LABELS[zone.zone].name}: ${zone.share}% of shots, ${opponent} rank ${zone.oppRank}`).join("; ");
  return (
    <svg viewBox="0 0 500 420" width="500" height="420" overflow="hidden" role="img" aria-label={`Shot distribution by court zone. ${summary}`} className={cn("mx-auto block h-full max-h-full w-auto max-w-full overflow-hidden", className)}>
      <rect x={10} y={10} width={480} height={400} rx={8} fill="#0B0E14" />
      {ZONE_SHAPES.map(({ zone, d }) => {
        const split = byZone.get(zone);
        if (!split) return null;
        const paint = ZONE_PAINT[zoneTone(split.oppRank)];
        return <path key={zone} d={d} fill={paint.fill} fillOpacity={paint.opacity} stroke={paint.stroke} strokeWidth={2} />;
      })}
      <path d="M 195,190 A 55,55 0 0,0 305,190" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={1.6} strokeDasharray="5 4" />
      <line x1={220} y1={32} x2={280} y2={32} stroke="#f8fafc" strokeWidth={3.5} />
      <circle cx={250} cy={43} r={10} fill="none" stroke="#f8fafc" strokeWidth={2.5} />
      {zones.map((split) => {
        const at = LABEL_AT[split.zone];
        const tone = ZONE_PAINT[zoneTone(split.oppRank)];
        const narrow = split.zone === "lc3" || split.zone === "rc3";
        const shareSize = narrow ? 22 : 34;
        const captionSize = narrow ? 12 : 16;
        return (
          <g key={split.zone} transform={`translate(${at.x}, ${at.y})`}>
            <text y={-4} textAnchor="middle" fill="#ffffff" fontSize={shareSize} fontWeight={700} stroke="#0B0E14" strokeWidth={5} paintOrder="stroke">
              {split.share}%
            </text>
            <text y={captionSize + 2} textAnchor="middle" fill={tone.text} fontSize={captionSize} fontWeight={700} stroke="#0B0E14" strokeWidth={4} paintOrder="stroke">
              {ZONE_LABELS[split.zone].short} #{split.oppRank}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
