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
      {!brief && network ? <span className="rounded-full bg-tint px-2 py-0.5 text-caption font-semibold text-fg-muted">{network}</span> : null}
    </div>
  );
}
