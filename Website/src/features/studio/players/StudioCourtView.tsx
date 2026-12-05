import type { ShotZoneSplit } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { ZONE_LABELS } from "@/lib/research/courtGeometry";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { zoneShade } from "@/lib/research/zoneShade";
import { StudioHalfCourt } from "./StudioHalfCourt";

/**
 * The court and the zones it paints, side by side once the card is wide
 * enough. The list names each zone in full and adds the field-goal rate the
 * drawing does not carry.
 */
export function StudioCourtView({ zones, opponent }: { zones: readonly ShotZoneSplit[]; opponent: string }) {
  if (zones.length === 0) return <p className="py-8 text-center text-body text-fg-muted">No shot zones posted.</p>;
  return (
    <div className="@container">
      <div className="grid items-center gap-x-6 gap-y-4 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
        <StudioHalfCourt zones={zones} opponent={opponent} className="mx-auto w-full max-w-lg" />
        <ul className="space-y-1.5">
          {zones.map((zone) => {
            const shade = zoneShade(zone.oppRank);
            return (
              <li key={zone.zone} {...flashKey(standOutTargets.split("zone", zone.zone))} className="rounded-lg bg-inset px-2.5 py-2">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 8 8" className="size-2.5 shrink-0" aria-hidden="true">
                    <circle cx="4" cy="4" r="4" fill={shade.fill} />
                  </svg>
                  <span className="min-w-0 flex-1 truncate text-label font-semibold text-fg">{ZONE_LABELS[zone.zone].name}</span>
                  <span className="shrink-0 text-label font-semibold text-fg tabular-nums">{zone.share}%</span>
                </div>
                <p className="mt-0.5 flex items-baseline justify-between gap-2 pl-4.5 text-caption tabular-nums">
                  <span className="text-fg-muted">{formatAverage(zone.fgPct)}% FG</span>
                  <span className="font-semibold" style={{ color: shade.text }}>
                    {opponent} #{zone.oppRank}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
