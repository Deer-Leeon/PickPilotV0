import { cn } from "@/lib/cn";
import { easternClock, tipWindow } from "@/lib/research/studio/tipWindow";

/** Clock, zone, window, and network. The games card and the matchup header share it. */
export function StudioTipMark({ startsAt, network, brief = false }: { startsAt: string; network: string; brief?: boolean }) {
  const window = tipWindow(startsAt);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <p className="text-body font-semibold text-fg tabular-nums">
        {easternClock(startsAt)} <span className="font-medium text-fg-muted">ET</span>
      </p>
      {!brief && window ? <p className="text-caption text-fg-subtle">{window}</p> : null}
      {!brief && network ? <span className={cn("rounded-full px-2 py-0.5 text-caption font-semibold", networkTone(network))}>{network}</span> : null}
    </div>
  );
}

function networkTone(network: string): string {
  if (network === "TNT") return "bg-accent-soft text-accent-fg";
  if (network === "ESPN") return "bg-bad/20 text-bad-fg";
  return "bg-tint text-fg-muted";
}
