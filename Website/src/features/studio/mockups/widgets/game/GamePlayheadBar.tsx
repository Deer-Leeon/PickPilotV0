import { cn } from "@/lib/cn";

/** Step the playhead by scoring play, or jump back to the final. */
export function GamePlayheadBar({
  prev,
  next,
  final,
  onPick,
  onFinal,
}: {
  prev: number | null;
  next: number | null;
  final: boolean;
  onPick: (order: number) => void;
  onFinal: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Step label="Previous score" disabled={prev === null} onClick={() => prev !== null && onPick(prev)} />
      <Step label="Next score" disabled={next === null} onClick={() => next !== null && onPick(next)} />
      <Step label="Jump to final" disabled={final} onClick={onFinal} />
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
