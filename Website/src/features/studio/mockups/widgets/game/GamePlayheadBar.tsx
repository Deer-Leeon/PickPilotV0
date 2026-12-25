import { cn } from "@/lib/cn";

/** Step the playhead by scoring play, or jump back to the last saved play. */
export function GamePlayheadBar({
  prev,
  next,
  atLast,
  live = false,
  onPick,
  onFinal,
}: {
  prev: number | null;
  next: number | null;
  atLast: boolean;
  live?: boolean;
  onPick: (order: number) => void;
  onFinal: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Step label="Previous score" disabled={prev === null} onClick={() => prev !== null && onPick(prev)} />
      <Step label="Next score" disabled={next === null} onClick={() => next !== null && onPick(next)} />
      <Step label={live ? "Jump to latest" : "Jump to final"} disabled={atLast} onClick={onFinal} />
    </div>
  );
}

function Step({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "tap-target max-sm:min-h-11 rounded-full px-3 text-label font-medium",
        disabled ? "bg-raised text-fg-faint" : "bg-raised text-fg hover:bg-tint active:bg-tint",
      )}
    >
      {label}
    </button>
  );
}
