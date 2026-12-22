import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";
import type { MockupOdds } from "@/lib/research/studio/mockupOdds";
import type { MockupPreview, MockupPreviewClub, MockupPreviewNoVig } from "@/lib/research/studio/mockupPreview";
import { RankedName } from "../../shared/RankedName";
import { PreviewText } from "../../shared/preview/PreviewText";
import { fieldLabel } from "../../shared/styles";
import { OddsMock } from "./OddsMock";

/** Both clubs' widget figures, the headline and sentences, then the same prices as Odds. */
export function AiPreviewMock({
  preview,
  odds,
}: {
  preview: MockupPreview | null;
  odds: MockupOdds | undefined;
}) {
  if (!preview) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  return (
    <div className="@container mt-5">
      <p className="text-caption text-fg-faint">
        {preview.matchup} · {formatWeekdayDate(preview.gameDate)}
      </p>
      <div className="mt-4 grid gap-4 @3xl:grid-cols-2">
        <ClubCard club={preview.away} selected={preview.side === "away"} />
        <ClubCard club={preview.home} selected={preview.side === "home"} />
      </div>
      <PreviewText preview={preview} className="mt-5" />
      <OddsMock row={odds} />
      {preview.noVig ? <NoVigBar preview={preview} reading={preview.noVig} /> : null}
    </div>
  );
}

function ClubCard({ club, selected }: { club: MockupPreviewClub; selected: boolean }) {
  const figures = [
    club.record ? { label: "Record", value: club.record } : null,
    club.place ? { label: "Place", value: club.place } : null,
    club.home ? { label: "Home", value: club.home } : null,
    club.road ? { label: "Road", value: club.road } : null,
    club.lastFiveWins !== null && club.lastFivePlayed !== null
      ? { label: "Last five", value: `${club.lastFiveWins} of ${club.lastFivePlayed}` }
      : null,
    club.ats ? { label: "ATS", value: club.ats } : null,
    club.rest ? { label: "Rest", value: club.rest } : null,
    club.recent ? { label: "Last 8 days", value: club.recent } : null,
  ].filter((figure): figure is { label: string; value: string } => figure !== null);
  return (
    <div className="min-w-0">
      <div className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
        <TeamLogo team={club.team} className="size-7!" />
        <p className={cn("min-w-0 flex-1 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
          <RankedName rank={club.rank} name={club.team.nickname} />
        </p>
      </div>
      {club.lastFiveResults.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5 px-2">
          {club.lastFiveResults.map((result, index) => (
            <span
              key={`${club.team.id}-${index}`}
              className={cn(
                "rounded-md bg-raised px-1.5 py-0.5 text-caption font-semibold",
                result === "win" ? "text-good-fg" : "text-bad-fg",
              )}
            >
              {result === "win" ? "W" : "L"}
            </span>
          ))}
        </div>
      ) : null}
      {figures.length > 0 ? (
        <dl className="mt-3 grid grid-cols-2 gap-2 @md:grid-cols-3">
          {figures.map((figure) => (
            <div key={figure.label} className="rounded-lg bg-raised px-3 py-2">
              <dt className={fieldLabel}>{figure.label}</dt>
              <dd className="mt-0.5 text-body font-semibold tabular-nums text-fg">{figure.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

function NoVigBar({ preview, reading }: { preview: MockupPreview; reading: MockupPreviewNoVig }) {
  return (
    <div className="mt-5">
      <div className="flex items-center gap-2">
        <p className="shrink-0 text-body font-semibold tabular-nums whitespace-nowrap">{reading.awayPercent}</p>
        <div className="flex h-2.5 min-w-0 flex-1 overflow-hidden rounded-full" aria-hidden="true">
          <div style={{ width: `${reading.awayShare * 100}%`, backgroundColor: preview.away.team.color }} />
          <div style={{ width: `${reading.homeShare * 100}%`, backgroundColor: preview.home.team.color }} />
        </div>
        <p className="shrink-0 text-body font-semibold tabular-nums whitespace-nowrap">{reading.homePercent}</p>
      </div>
      <p className="mt-2 text-caption text-fg-subtle">Win chance, the market&apos;s view: the saved moneyline with the vig taken out.</p>
    </div>
  );
}
