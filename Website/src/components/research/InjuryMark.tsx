import { BandageIcon } from "@/components/shell/icons";
import { HintButton } from "@/components/ui/HintButton";
import { cn } from "@/lib/cn";
import type { InjuryMark as Mark, InjuryTone } from "@/lib/research/injuryMark";

const TONES: Record<InjuryTone, { text: string; fill: string }> = {
  warn: { text: "text-warn-fg", fill: "hover:bg-warn-fg/15 active:bg-warn-fg/15 data-open:bg-warn-fg/15" },
  bad: { text: "text-bad-fg", fill: "hover:bg-bad-fg/15 active:bg-bad-fg/15 data-open:bg-bad-fg/15" },
};

/** The side of the square `InjuryMark` draws, for the room a row leaves it. */
export const INJURY_MARK_SLOT = "size-6 shrink-0";

/**
 * A bandage beside a player whose availability is in doubt, or who is out. Hover, focus or
 * a tap opens his status and the reason. Do not place it inside a link.
 */
export function InjuryMark({
  mark,
  written = false,
  className,
  ...hint
}: {
  mark: Mark;
  /** Writes the status out beside the icon. */
  written?: boolean;
  className?: string;
  held?: boolean;
  onRelease?: () => void;
  inList?: boolean;
}) {
  const tone = TONES[mark.tone];
  return (
    <HintButton
      {...hint}
      // Under the name, so the bubble leaves the name in view.
      side={written ? "bottom" : "top"}
      label={mark.spoken}
      data-injury-mark={mark.status}
      hint={
        <>
          <span className={cn("block font-semibold", tone.text)}>{mark.label}</span>
          {mark.reason ? <span className="mt-0.5 block break-words">{mark.reason}</span> : null}
        </>
      }
      className={cn(
        "inline-flex items-center justify-center rounded-md align-middle",
        written ? "gap-1 px-1 font-semibold whitespace-nowrap" : INJURY_MARK_SLOT,
        tone.text,
        tone.fill,
        className,
      )}
    >
      <BandageIcon className={written ? "size-4 shrink-0" : "size-[1.125rem]"} />
      {written ? mark.label : null}
    </HintButton>
  );
}

/** The mark's words for a row's `aria-describedby`. */
export function InjuryNote({ mark, id }: { mark: Mark; id: string }) {
  return (
    <span id={id} hidden>
      {mark.spoken}
    </span>
  );
}

interface Count {
  count: number;
  tone: InjuryTone;
  spoken: string;
}

/** How many marked players a folded group holds, one count per tone. It sits inside the group's button and wraps as one piece. */
export function InjuryCounts({ counts }: { counts: readonly Count[] }) {
  if (counts.length === 0) return null;
  return (
    <>
      {" "}
      <span className="ml-1 inline-flex items-center gap-2 align-bottom whitespace-nowrap">
        {counts.map(({ count, tone, spoken }, index) => (
          <span key={tone} data-injury-count={count} className={cn("inline-flex items-center gap-1 font-semibold tabular-nums", TONES[tone].text)}>
            <BandageIcon className="size-4" />
            <span aria-hidden="true">{count}</span>
            <span className="sr-only">{`${index === 0 ? "(" : ", "}${spoken}${index === counts.length - 1 ? ")" : ""}`}</span>
          </span>
        ))}
      </span>
    </>
  );
}
