import type { PointerEvent } from "react";
import { cn } from "@/lib/cn";
import type { CourtZoneId } from "@/lib/research/broadcast/broadcastProps";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { zoneShade } from "@/lib/research/zoneShade";
import type { ZoneRow } from "@/lib/research/zones";

/** The shot zones' figures. A row selects its zone on the court. */
export function ZoneList({
  rows,
  comparing,
  opponentAbbr,
  selected,
  onSelect,
  onHover,
  className,
}: {
  rows: readonly ZoneRow[];
  comparing: boolean;
  opponentAbbr: string;
  selected: CourtZoneId | null;
  onSelect: (zone: CourtZoneId) => void;
  /** A mouse preview. A tap does not count, because it also fires enter and leave. */
  onHover?: (zone: CourtZoneId | null) => void;
  className?: string;
}) {
  const preview = (next: CourtZoneId | null) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") onHover?.(next);
  };
  if (rows.length === 0) return <p className={cn("px-3 pb-3 text-body text-fg-muted", className)}>No zone data.</p>;
  return (
    <ul className={cn("flex flex-col gap-1 px-2 pb-2", className)}>
      {rows.map((row) => {
        const shade = row.oppRank !== null ? zoneShade(row.oppRank) : null;
        const active = selected === row.id;
        return (
          <li key={row.id}>
            <button
              {...flashKey(standOutTargets.split("zone", row.id))}
              type="button"
              aria-pressed={active}
              onPointerEnter={preview(row.id)}
              onPointerLeave={preview(null)}
              onClick={() => onSelect(row.id)}
              className={cn(
                "flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left text-label transition-colors",
                active ? "bg-active text-fg" : "text-fg-soft hover:bg-tint active:bg-tint",
              )}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2">
                {shade ? <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: shade.fill }} /> : null}
                <span className="min-w-0 font-medium">{row.label}</span>
              </span>
              <span className="shrink-0 text-right tabular-nums">
                {row.share !== null ? (
                  <span className="font-semibold" style={shade ? { color: shade.text } : undefined}>
                    {row.share}%
                  </span>
                ) : (
                  <span className="text-fg-muted">No data</span>
                )}
                {comparing ? (
                  <span className="text-fg-muted"> · B {row.partnerShare !== null ? `${row.partnerShare}%` : "no data"}</span>
                ) : row.oppRank !== null ? (
                  <span className="text-fg-muted">
                    {" "}
                    · vs {opponentAbbr} #{row.oppRank}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
