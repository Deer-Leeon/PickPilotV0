import type { RadarAxis } from "@/data/types";
import { RADAR_AXES } from "@/lib/research/matchup";
import { radarRadii } from "@/lib/research/studio/studioRadar";

const CENTER = 110;
const MAX = 68;

/**
 * Both teams' stored radar ranks. Rank 1 is the outer ring. The labels are in
 * viewBox units, so where the card (the container) is narrower than the
 * radar's 18rem they grow to stay at least 12px on screen.
 */
export function TeamRadar({
  awayAbbr,
  homeAbbr,
  away,
  home,
  awayColor,
  homeColor,
}: {
  awayAbbr: string;
  homeAbbr: string;
  away: Record<RadarAxis, number>;
  home: Record<RadarAxis, number>;
  awayColor: string;
  homeColor: string;
}) {
  const awayRadii = radarRadii(away);
  const homeRadii = radarRadii(home);
  const summary = RADAR_AXES.map((axis) => `${axis.label}: ${awayAbbr} #${away[axis.id]}, ${homeAbbr} #${home[axis.id]}`).join("; ");
  return (
    <div>
      <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-72" role="img" aria-label={summary}>
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <polygon key={scale} points={ring(scale)} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        ))}
        {RADAR_AXES.map((axis, index) => {
          const [x, y] = vertex(index, MAX);
          return <line key={axis.id} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />;
        })}
        {awayRadii ? <polygon points={shape(awayRadii)} fill={awayColor} fillOpacity="0.16" stroke={awayColor} strokeWidth="1.75" /> : null}
        {homeRadii ? <polygon points={shape(homeRadii)} fill={homeColor} fillOpacity="0.16" stroke={homeColor} strokeWidth="1.75" /> : null}
        {RADAR_AXES.map((axis, index) => {
          const [x, y] = vertex(index, MAX + 22);
          return (
            <text key={axis.id} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill="#B3ADA2" fontSize="11" className="@max-[18rem]:[font-size:12.5px]">
              {axis.label}
            </text>
          );
        })}
      </svg>
      <div className="mt-2 flex justify-center gap-2 text-label">
        <Legend abbr={awayAbbr} color={awayColor} />
        <Legend abbr={homeAbbr} color={homeColor} />
      </div>
    </div>
  );
}

export function Legend({ abbr, color }: { abbr: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-0.5 font-medium text-fg-soft">
      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: color }} />
      {abbr}
    </span>
  );
}

function vertex(index: number, radius: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / RADAR_AXES.length;
  return [CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius];
}

function ring(scale: number): string {
  return RADAR_AXES.map((_, index) => vertex(index, MAX * scale).join(",")).join(" ");
}

function shape(radii: readonly number[]): string {
  return radii.map((radius, index) => vertex(index, MAX * radius).join(",")).join(" ");
}
