import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { LiveBoxRow } from "@/lib/research/studio/mockupLive";
import { fieldLabel } from "../../../shared/styles";

function pair(made: number | null, attempted: number | null): string {
  if (made === null || attempted === null) return "—";
  return `${made}-${attempted}`;
}

function shown(value: number | null): string {
  return value === null ? "—" : String(value);
}

/** The selected player's counting line as of the playhead, including minutes on the floor. */
export function GamePlayerStrip({
  name,
  headshotKey,
  line,
}: {
  name: string;
  headshotKey: string | null;
  line: LiveBoxRow | null;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-raised px-3 py-3">
      <PlayerAvatar name={name} headshotKey={headshotKey} className="size-11" />
      <div className="min-w-0 flex-1">
        <p data-fit className="text-name font-semibold text-fg">
          {name}
        </p>
        {line === null ? (
          <p className="mt-1 text-body text-fg-muted">He is not on this tape.</p>
        ) : (
          <dl className="mt-2 grid grid-cols-3 gap-2 @md:grid-cols-6">
            <Stat label="MIN" value={line.min === null ? "—" : line.min.toFixed(1)} />
            <Stat label="PTS" value={shown(line.pts)} />
            <Stat label="REB" value={shown(line.reb)} />
            <Stat label="AST" value={shown(line.ast)} />
            <Stat label="FG" value={pair(line.fgm, line.fga)} />
            <Stat label="3PT" value={pair(line.fg3m, line.fg3a)} />
          </dl>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className={fieldLabel}>{label}</dt>
      <dd data-fit className="text-body font-semibold tabular-nums text-fg">
        {value}
      </dd>
    </div>
  );
}
