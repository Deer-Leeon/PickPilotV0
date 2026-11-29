import type { RadarAxis } from "@/data/types";
import { cn } from "@/lib/cn";
import { RADAR_AXES, rankToRadarScore } from "@/lib/research/matchup";
import { rankEdge } from "./teamRankRibbon";

interface TeamHexProps {
  abbr: string;
  ranks: Record<RadarAxis, number>;
  opponent: Record<RadarAxis, number>;
  tone: "away" | "home";
  className?: string;
  onSelect?: () => void;
  concealed?: boolean;
  /** Flight copy: no card fill, so both shapes can show through each other. */
  bare?: boolean;
  /** Flight copy: the polygon alone, without rings or corner labels. */
  shapeOnly?: boolean;
}

const CX = 110;
const CY = 108;
const RADIUS = 62;
const ANGLES = [-90, -30, 30, 90, 150, 210].map((degrees) => (degrees * Math.PI) / 180);
const RINGS = [0.25, 0.5, 0.75, 1];

function point(score: number, index: number): [number, number] {
  const radius = score * RADIUS;
  return [Number((CX + radius * Math.cos(ANGLES[index])).toFixed(1)), Number((CY + radius * Math.sin(ANGLES[index])).toFixed(1))];
}

const polygon = (scores: readonly number[]) => scores.map((score, index) => point(score, index).join(",")).join(" ");

function cornerFill(edge: ReturnType<typeof rankEdge>, tone: "away" | "home") {
  if (edge === "better") return tone === "away" ? "#FCD34D" : "#6EE7B7";
  if (edge === "worse") return "#475569";
  return "#94A3B8";
}

/** One team's season radar. Rank 1 sits on the outer ring. */
export function TeamHex({ abbr, ranks, opponent, tone, className, onSelect, concealed, bare, shapeOnly }: TeamHexProps) {
  const scores = RADAR_AXES.map((axis) => rankToRadarScore(ranks[axis.id]));
  const summary = RADAR_AXES.map((axis) => `${axis.label} #${ranks[axis.id]}`).join(", ");
  const away = tone === "away";

  return (
    <button
      type="button"
      data-team-hex={tone}
      onClick={onSelect}
      aria-label={`${abbr} season ranks. ${summary}`}
      tabIndex={concealed ? -1 : 0}
      aria-hidden={concealed || undefined}
      className={cn(
        "flex h-full min-h-0 w-full items-center justify-center overflow-hidden",
        bare ? "bg-transparent" : "cursor-pointer rounded-xl border border-white/10 bg-[#11141B]/85 px-3 py-2",
        concealed && "invisible",
        className,
      )}
    >
      <svg viewBox="0 0 220 216" aria-hidden="true" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        {shapeOnly ? null : RINGS.map((ring) => (
          <polygon key={ring} points={polygon(ANGLES.map(() => ring))} fill="none" stroke="#334155" strokeWidth={ring === 1 ? 1.4 : 1} />
        ))}
        {shapeOnly ? null : ANGLES.map((_, index) => {
          const [x, y] = point(1, index);
          return <line key={index} x1={CX} y1={CY} x2={x} y2={y} stroke="#334155" strokeWidth={1} />;
        })}
        <polygon points={polygon(scores)} fill={away ? "rgba(245,158,11,0.22)" : "rgba(16,185,129,0.22)"} stroke={away ? "#F59E0B" : "#10B981"} strokeWidth={2} />
        {shapeOnly ? null : RADAR_AXES.map((axis, index) => {
          const [x, y] = point(1.34, index);
          const edge = rankEdge(ranks[axis.id], opponent[axis.id]);
          const fill = cornerFill(edge, tone);
          return (
            <text key={axis.id} x={x} y={y} textAnchor="middle" fontSize={9} fontFamily="ui-monospace, monospace">
              <tspan x={x} dy="-0.35em" fill="#E2E8F0">{axis.label}</tspan>
              <tspan x={x} dy="1.15em" fill={fill}>#{ranks[axis.id]}</tspan>
            </text>
          );
        })}
      </svg>
    </button>
  );
}

/** Both season radars on one hexagon. The better rank on each corner stays bright. */
export function MergedHex({
  awayAbbr,
  homeAbbr,
  away,
  home,
}: {
  awayAbbr: string;
  homeAbbr: string;
  away: Record<RadarAxis, number>;
  home: Record<RadarAxis, number>;
}) {
  const awayScores = RADAR_AXES.map((axis) => rankToRadarScore(away[axis.id]));
  const homeScores = RADAR_AXES.map((axis) => rankToRadarScore(home[axis.id]));
  const summary = RADAR_AXES.map((axis) => `${axis.label} ${awayAbbr} #${away[axis.id]}, ${homeAbbr} #${home[axis.id]}`).join("; ");

  return (
    <svg viewBox="0 0 220 216" role="img" aria-label={summary} className="h-full w-full">
      {RINGS.map((ring) => (
        <polygon key={ring} points={polygon(ANGLES.map(() => ring))} fill="none" stroke="#334155" strokeWidth={ring === 1 ? 1.4 : 1} />
      ))}
      {ANGLES.map((_, index) => {
        const [x, y] = point(1, index);
        return <line key={index} x1={CX} y1={CY} x2={x} y2={y} stroke="#334155" strokeWidth={1} />;
      })}
      <polygon points={polygon(awayScores)} fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth={2} />
      <polygon points={polygon(homeScores)} fill="rgba(16,185,129,0.22)" stroke="#10B981" strokeWidth={2} />
      {RADAR_AXES.map((axis, index) => {
        const [x, y] = point(1.38, index);
        const awayEdge = rankEdge(away[axis.id], home[axis.id]);
        const homeEdge = rankEdge(home[axis.id], away[axis.id]);
        return (
          <text key={axis.id} x={x} y={y} textAnchor="middle" fontSize={9} fontFamily="ui-monospace, monospace">
            <tspan x={x} dy="-0.7em" fill="#E2E8F0">{axis.label}</tspan>
            <tspan x={x} dy="1.2em" fill={cornerFill(awayEdge, "away")}>#{away[axis.id]}</tspan>
            <tspan fill="#64748B"> </tspan>
            <tspan fill={cornerFill(homeEdge, "home")}>#{home[axis.id]}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
