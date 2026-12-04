import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { CourtZoneId } from "@/lib/research/broadcast/broadcastProps";

export interface SpatialZone {
  zone: CourtZoneId;
  share: number;
  oppRank: number | null;
}

type ZoneTone = "favorable" | "neutral" | "tough";

const ARC = "M 30 0 L 30 140 A 237.5 237.5 0 0 0 470 140 L 470 0";

const ZONE_PATH: Record<CourtZoneId, string> = {
  paint: "M 170 0 H 330 V 190 H 170 Z",
  lc3: "M 0 0 H 30 V 140 H 0 Z",
  rc3: "M 470 0 H 500 V 140 H 470 Z",
  atb3: "M 30 140 A 237.5 237.5 0 0 0 470 140 L 470 470 L 30 470 Z",
  mid: `${ARC} Z M 170 0 H 330 V 190 H 170 Z`,
};

const PILL_AT: Record<CourtZoneId, string> = {
  paint: "left-1/2 top-[23%]",
  lc3: "left-[7%] top-[16%]",
  rc3: "left-[93%] top-[16%]",
  atb3: "left-1/2 top-[68%]",
  mid: "left-[27%] top-[43%]",
};

const PILL_LABEL: Record<CourtZoneId, string> = {
  paint: "Paint",
  lc3: "Left corner 3",
  rc3: "Right corner 3",
  atb3: "Above the break",
  mid: "Mid-range",
};

const SPOT: Record<CourtZoneId, { cx: number; cy: number; r: number }> = {
  paint: { cx: 250, cy: 95, r: 110 },
  lc3: { cx: 15, cy: 70, r: 80 },
  rc3: { cx: 485, cy: 70, r: 80 },
  atb3: { cx: 250, cy: 340, r: 150 },
  mid: { cx: 135, cy: 211, r: 120 },
};

const TONE_RGB: Record<ZoneTone, string> = {
  favorable: "16,185,129",
  neutral: "245,158,11",
  tough: "148,163,184",
};

const TONE_ALPHA: Record<ZoneTone, number> = { favorable: 0.22, neutral: 0.2, tough: 0.08 };
const HOT_ALPHA: Record<ZoneTone, number> = { favorable: 0.45, neutral: 0.42, tough: 0.22 };

const FOCUS_STROKE: Record<ZoneTone, string> = {
  favorable: "#10B981",
  neutral: "#F59E0B",
  tough: "#64748B",
};

const GRID_X = [50, 100, 150, 200, 250, 300, 350, 400, 450];
const GRID_Y = [50, 100, 150, 200, 250, 300, 350, 400, 450];
const HASH_Y = [70, 80, 110, 140];

/** Rank 20 or softer is favorable. Rank 10 or better is a top-10 defense. */
export function zoneTone(rank: number | null): ZoneTone | null {
  if (rank === null || !Number.isFinite(rank)) return null;
  if (rank >= 20) return "favorable";
  if (rank <= 10) return "tough";
  return "neutral";
}

const ZONE_IDS = Object.keys(ZONE_PATH) as CourtZoneId[];

/** A vertical half-court. The hoop is at the top and half-court is at y = 470. */
export function SpatialCourt({
  zones,
  partnerZones = null,
  teamAbbr,
  opponentAbbr,
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  zones: readonly SpatialZone[];
  partnerZones?: readonly SpatialZone[] | null;
  teamAbbr: string;
  opponentAbbr: string;
  selected: CourtZoneId | null;
  hovered: CourtZoneId | null;
  onSelect: (zone: CourtZoneId) => void;
  onHover: (zone: CourtZoneId | null) => void;
}) {
  const focus = hovered ?? selected;
  const comparing = partnerZones !== null;
  return (
    <div className="absolute inset-0 grid place-items-center [container-type:size]">
      <div className="relative mx-auto aspect-[500/470] h-[min(100cqh,calc(100cqw*470/500))] w-[min(100cqw,calc(100cqh*500/470))]">
        <svg viewBox="0 0 500 470" preserveAspectRatio="xMidYMid meet" className="h-full w-full" role="img" aria-label={`${teamAbbr} shot zones against ${opponentAbbr}`}>
          <defs>
            <radialGradient id="spatial-spot" cx="46%" cy="50%" r="58%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="70%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            {comparing
              ? ZONE_IDS.flatMap((id) => {
                  const spot = SPOT[id];
                  return (["a", "b"] as const).flatMap((side) => {
                    const share = (side === "a" ? zones : partnerZones)?.find((zone) => zone.zone === id)?.share;
                    if (share === undefined) return [];
                    const glow = shareGlow(share);
                    const rgb = side === "a" ? "245,158,11" : "16,185,129";
                    return [(
                      <radialGradient key={`${side}-${id}`} id={`spatial-${side}-${id}`} cx={spot.cx} cy={spot.cy} r={glow.radius} gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor={`rgba(${rgb},${glow.alpha})`} />
                        <stop offset="100%" stopColor={`rgba(${rgb},0)`} />
                      </radialGradient>
                    )];
                  });
                })
              : zones.map((zone) => {
                  const tone = zoneTone(zone.oppRank);
                  if (!tone) return null;
                  const spot = SPOT[zone.zone];
                  const hot = zone.zone === hovered || zone.zone === selected;
                  return (
                    <radialGradient key={zone.zone} id={`spatial-${zone.zone}`} cx={spot.cx} cy={spot.cy} r={spot.r} gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor={`rgba(${TONE_RGB[tone]},${hot ? HOT_ALPHA[tone] : TONE_ALPHA[tone]})`} />
                      <stop offset="100%" stopColor={`rgba(${TONE_RGB[tone]},0)`} />
                    </radialGradient>
                  );
                })}
          </defs>
          <rect width="500" height="470" fill="#12161F" />
          <rect width="500" height="470" fill="url(#spatial-spot)" />
          <g stroke="#334155" strokeWidth="1" opacity="0.28">
            {GRID_X.map((x) => (
              <line key={`x${x}`} x1={x} y1="0" x2={x} y2="470" />
            ))}
            {GRID_Y.map((y) => (
              <line key={`y${y}`} x1="0" y1={y} x2="500" y2={y} />
            ))}
          </g>
          {ZONE_IDS.map((id) => {
            const zone = zones.find((item) => item.zone === id);
            const tone = zone ? zoneTone(zone.oppRank) : null;
            const dim = focus !== null && id !== focus;
            const partnerShare = partnerZones?.find((item) => item.zone === id)?.share;
            const fills = comparing
              ? [
                  zone ? `url(#spatial-a-${id})` : null,
                  partnerShare !== undefined ? `url(#spatial-b-${id})` : null,
                ].filter((fill): fill is string => fill !== null)
              : [tone ? `url(#spatial-${id})` : "transparent"];
            return fills.map((fill, index) => (
              <path
                key={`${id}-${index}`}
                d={ZONE_PATH[id]}
                fill={fill}
                fillRule={id === "mid" ? "evenodd" : undefined}
                opacity={dim ? 0.55 : 1}
                className="cursor-pointer"
                onMouseEnter={() => onHover(id)}
                onMouseLeave={() => onHover(null)}
                onClick={() => onSelect(id)}
              />
            ));
          })}
          <CourtLines />
          <g fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="4 4" pointerEvents="none">
            {ZONE_IDS.map((id) => (
              <path key={`${id}-edge`} d={ZONE_PATH[id]} fillRule={id === "mid" ? "evenodd" : undefined} />
            ))}
          </g>
          <g fill="none" strokeWidth="1.5" pointerEvents="none">
            {zones.map((zone) => {
              const tone = zoneTone(zone.oppRank);
              if (zone.zone !== focus || !tone) return null;
              return <path key={`${zone.zone}-focus`} d={ZONE_PATH[zone.zone]} stroke={FOCUS_STROKE[tone]} fillRule={zone.zone === "mid" ? "evenodd" : undefined} />;
            })}
          </g>
        </svg>
        {ZONE_IDS.map((id) => {
          const zone = zones.find((item) => item.zone === id);
          const other = partnerZones?.find((item) => item.zone === id);
          if (!zone && !other) return null;
          const hot = id === hovered || id === selected;
          const line = comparing
            ? [zone ? `A ${zone.share}%` : null, other ? `B ${other.share}%` : null].filter(Boolean).join(" vs ")
            : `${zone?.share}%${zone?.oppRank !== null && zone?.oppRank !== undefined ? ` · ${opponentAbbr} #${zone.oppRank}` : ""}`;
          return (
            <button
              key={id}
              {...flashKey(standOutTargets.split("zone", id))}
              type="button"
              aria-pressed={id === selected}
              onMouseEnter={() => onHover(id)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onSelect(id)}
              className={cn(
                "absolute z-10 max-w-[46%] -translate-y-1/2 rounded px-2 py-1 text-center text-caption leading-tight text-fg backdrop-blur-md",
                hot ? "bg-raised/90" : "bg-inset/90",
                id === "lc3" ? "top-[16%] left-1 translate-x-0" : id === "rc3" ? "top-[16%] right-1 translate-x-0" : cn("-translate-x-1/2", PILL_AT[id]),
              )}
            >
              <span className="block">{PILL_LABEL[id]}</span>
              <span className="block text-fg-muted">{line}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function shareGlow(share: number): { radius: number; alpha: number } {
  return { radius: 36 + share * 1.15, alpha: 0.08 + (share / 100) * 0.34 };
}

function CourtLines() {
  return (
    <g pointerEvents="none">
      <g fill="none" stroke="#334155" strokeWidth="2">
        <rect width="500" height="470" />
        <path d={ARC} />
      </g>
      <g fill="none" stroke="#475569" strokeWidth="2">
        <path d="M 170 0 H 330 V 190 H 170 Z" />
        <path d="M 190 190 A 60 60 0 0 1 310 190" />
        <path d="M 190 190 A 60 60 0 0 0 310 190" strokeDasharray="6 6" />
        <path d="M 210 52.5 A 40 40 0 0 0 290 52.5" />
        <line x1="220" y1="40" x2="280" y2="40" />
        <circle cx="250" cy="52.5" r="7.5" />
        <line x1="0" y1="470" x2="500" y2="470" />
        <path d="M 190 470 A 60 60 0 0 1 310 470" />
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
