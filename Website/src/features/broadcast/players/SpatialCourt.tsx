import { cn } from "@/lib/cn";
import type { CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { zoneShade } from "@/lib/research/zoneShade";

export interface SpatialZone {
  zone: CourtZoneId;
  share: number;
  oppRank: number | null;
}

const ARC = "M 30 0 L 30 140 A 237.5 237.5 0 0 0 470 140 L 470 0";
/** The baseline. Closer to the arc than a full half-court, so the drawing stays short. */
const FLOOR = 340;

const ZONE_PATH: Record<CourtZoneId, string> = {
  paint: "M 170 0 H 330 V 190 H 170 Z",
  lc3: "M 0 0 H 30 V 140 H 0 Z",
  rc3: "M 470 0 H 500 V 140 H 470 Z",
  atb3: `M 30 140 A 237.5 237.5 0 0 0 470 140 L 470 ${FLOOR} L 30 ${FLOOR} Z`,
  mid: `${ARC} Z M 170 0 H 330 V 190 H 170 Z`,
};

const PILL_AT: Record<CourtZoneId, string> = {
  paint: "left-1/2 top-[23%]",
  lc3: "left-[7%] top-[16%]",
  rc3: "left-[93%] top-[16%]",
  atb3: "left-1/2 top-[92%]",
  mid: "left-[27%] top-[43%]",
};

const PILL_LABEL: Record<CourtZoneId, string> = {
  paint: "Paint",
  lc3: "Left corner 3",
  rc3: "Right corner 3",
  atb3: "Above the break",
  mid: "Mid-range",
};

const GRID_X = [50, 100, 150, 200, 250, 300, 350, 400, 450];
const GRID_Y = [50, 100, 150, 200, 250, 300];
const HASH_Y = [70, 80, 110, 140];

const ZONE_IDS = Object.keys(ZONE_PATH) as CourtZoneId[];

/** A vertical half-court. The hoop is at the top and the baseline is at `FLOOR`. */
export function SpatialCourt({
  zones,
  partnerZones = null,
  teamAbbr,
  opponentAbbr,
  onSelect,
}: {
  zones: readonly SpatialZone[];
  partnerZones?: readonly SpatialZone[] | null;
  teamAbbr: string;
  opponentAbbr: string;
  onSelect: (zone: CourtZoneId) => void;
}) {
  const comparing = partnerZones !== null;
  return (
    <div className="absolute inset-0 grid place-items-center [container-type:size]">
      <div className="relative mx-auto aspect-[500/340] h-[min(100cqh,calc(100cqw*340/500))] w-[min(100cqw,calc(100cqh*500/340))]">
        <svg viewBox={`0 0 500 ${FLOOR}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full" role="img" aria-label={`${teamAbbr} shot zones against ${opponentAbbr}`}>
          <defs>
            <radialGradient id="spatial-spot" cx="46%" cy="50%" r="58%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="70%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
          </defs>
          <rect width="500" height={FLOOR} fill="#12161F" />
          <rect width="500" height={FLOOR} fill="url(#spatial-spot)" />
          <g stroke="#334155" strokeWidth="1" opacity="0.28">
            {GRID_X.map((x) => (
              <line key={`x${x}`} x1={x} y1="0" x2={x} y2={FLOOR} />
            ))}
            {GRID_Y.map((y) => (
              <line key={`y${y}`} x1="0" y1={y} x2="500" y2={y} />
            ))}
          </g>
          {ZONE_IDS.map((id) => {
            const zone = zones.find((item) => item.zone === id);
            const shade = zone && zone.oppRank !== null ? zoneShade(zone.oppRank) : null;
            return (
              <path
                key={id}
                d={ZONE_PATH[id]}
                fill={shade ? shade.fill : "transparent"}
                fillOpacity={shade ? 0.9 : 1}
                fillRule={id === "mid" ? "evenodd" : undefined}
                className="cursor-pointer"
                onClick={() => onSelect(id)}
              />
            );
          })}
          <CourtLines />
          <g fill="none" strokeWidth="2.5" pointerEvents="none">
            {ZONE_IDS.map((id) => {
              const zone = zones.find((item) => item.zone === id);
              const shade = zone && zone.oppRank !== null ? zoneShade(zone.oppRank) : null;
              return <path key={`${id}-edge`} d={ZONE_PATH[id]} stroke={shade ? shade.stroke : "rgba(244,241,234,0.55)"} fillRule={id === "mid" ? "evenodd" : undefined} />;
            })}
          </g>
        </svg>
        {ZONE_IDS.map((id) => {
          const zone = zones.find((item) => item.zone === id);
          const other = partnerZones?.find((item) => item.zone === id);
          if (!zone && !other) return null;
          const rank = zone?.oppRank;
          const shade = rank !== null && rank !== undefined ? zoneShade(rank) : null;
          return (
            <button
              key={id}
              {...flashKey(standOutTargets.split("zone", id))}
              type="button"
              onClick={() => onSelect(id)}
              className={cn(
                "absolute z-10 max-w-[42%] -translate-y-1/2 rounded bg-inset px-2 py-1 text-center text-caption leading-tight text-fg",
                id === "lc3" ? "top-[16%] left-1 translate-x-0" : id === "rc3" ? "top-[16%] right-1 translate-x-0" : cn("-translate-x-1/2", PILL_AT[id]),
              )}
            >
              <span className="block font-semibold">{PILL_LABEL[id]}</span>
              <span className="block tabular-nums">
                <span style={shade ? { color: shade.text } : undefined}>{zone?.share ?? other?.share}%</span>
                {comparing && other ? <span className="text-fg-muted"> · B {other.share}%</span> : null}
                {!comparing && shade ? <span style={{ color: shade.text }}> · {opponentAbbr} #{rank}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CourtLines() {
  return (
    <g pointerEvents="none">
      <g fill="none" stroke="#334155" strokeWidth="2">
        <rect width="500" height={FLOOR} />
        <path d={ARC} />
      </g>
      <g fill="none" stroke="#475569" strokeWidth="2">
        <path d="M 170 0 H 330 V 190 H 170 Z" />
        <path d="M 190 190 A 60 60 0 0 1 310 190" />
        <path d="M 190 190 A 60 60 0 0 0 310 190" strokeDasharray="6 6" />
        <path d="M 210 52.5 A 40 40 0 0 0 290 52.5" />
        <line x1="220" y1="40" x2="280" y2="40" />
        <circle cx="250" cy="52.5" r="7.5" />
        <line x1="0" y1={FLOOR} x2="500" y2={FLOOR} />
        <path d={`M 190 ${FLOOR} A 60 60 0 0 1 310 ${FLOOR}`} />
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
