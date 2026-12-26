import { easternClock, tipWindow } from "@/lib/research/studio/tipWindow";
import { StudioLiveMark } from "./StudioLiveMark";

const STATUS_LABEL = { final: "Final", postponed: "Postponed", live: "Live" } as const;

/** Clock, zone, window, and network. The games card and the matchup header share it. */
export function StudioTipMark({
  startsAt,
  network,
  status,
  brief = false,
}: {
  startsAt: string;
  network: string;
  status?: keyof typeof STATUS_LABEL | "scheduled";
  brief?: boolean;
}) {
  const window = tipWindow(startsAt);
  const label = status && status !== "scheduled" ? STATUS_LABEL[status] : null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <p className="text-body font-semibold whitespace-nowrap text-fg tabular-nums">
        {easternClock(startsAt)} <span className="font-medium text-fg-muted">ET</span>
      </p>
      {status === "live" ? <StudioLiveMark /> : label ? <p className="text-caption font-semibold text-fg-muted">{label}</p> : null}
      {!brief && (!status || status === "scheduled") && window ? <p className="text-caption text-fg-subtle">{window}</p> : null}
      {!brief && network ? <span className="rounded-full bg-tint px-2 py-0.5 text-caption font-semibold text-fg-muted">{network}</span> : null}
    </div>
  );
}
