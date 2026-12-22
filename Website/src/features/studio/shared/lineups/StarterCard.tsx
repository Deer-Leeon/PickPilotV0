import Link from "next/link";
import type { ReactNode } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamWash } from "@/components/media/TeamWash";
import { Badge } from "@/components/ui/Badge";
import type { Player, SampleLine } from "@/data/types";
import { cn } from "@/lib/cn";
import { STARTER_STATUS_LABELS, type StarterStatus } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { SampleFigures } from "../SampleFigures";
import { STATUS_TONE } from "../injuries/statusTone";

/**
 * One starter: name, position, and points, rebounds and assists for a sample.
 * A card too narrow to give the name about 7rem beside a headshot drops the headshot;
 * the figures are always rows. Under 7rem the name steps down a size so a long surname fits whole.
 * With `href` the name opens his page; with `flash` a stand-out can point at the card.
 * With `status` his injury report standing is tagged after the position.
 */
export function StarterCard({
  player,
  line,
  color,
  href,
  flash = false,
  selected = false,
  digits,
  status,
}: {
  /** College positions are the feed's own letters, so any text is taken. */
  player: Pick<Player, "id" | "name" | "headshotKey"> & { position: string };
  line: SampleLine;
  color: string;
  href?: string;
  flash?: boolean;
  /** Filled, for the player the page is about. */
  selected?: boolean;
  /** 0 for one game's line. */
  digits?: 0 | 1;
  /** His standing on tonight's injury report. Left out when no report is shown. */
  status?: StarterStatus;
}) {
  const who: ReactNode = (
    <>
      <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="hidden size-10! @[10rem]:flex" />
      <span className="min-w-0">
        <span className={cn("block text-label font-semibold text-balance break-words @[7rem]:text-body", selected ? "text-selected-fg" : "text-fg", href && "group-hover:text-accent-fg")}>
          {player.name}
        </span>
        {status ? (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className={cn("text-caption", selected ? "text-selected-fg" : "text-fg-muted")}>{player.position}</span>
            <Badge tone={STATUS_TONE[status]}>{STARTER_STATUS_LABELS[status]}</Badge>
          </span>
        ) : (
          <span className={cn("block text-caption", selected ? "text-selected-fg" : "text-fg-muted")}>{player.position}</span>
        )}
      </span>
    </>
  );
  return (
    <div
      {...(flash ? flashKey(standOutTargets.player(player.id)) : {})}
      className={cn("relative z-0 @container min-w-0 rounded-lg px-3 py-2.5", selected ? "bg-selected text-selected-fg" : "bg-card")}
    >
      {selected ? null : <TeamWash color={color} quiet />}
      {href ? (
        <Link href={href} className="group flex min-w-0 items-center gap-3 max-sm:min-h-11">
          {who}
        </Link>
      ) : (
        <div className="flex min-w-0 items-center gap-3">{who}</div>
      )}
      <SampleFigures line={line} layout="rows" selected={selected} digits={digits} />
    </div>
  );
}
