"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { SlateDate, Team } from "@/data/types";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import { formatGameCount, formatSlateDate, formatWeekdayDate } from "@/lib/format";
import { routes } from "@/lib/routes";
import { slatePhases, type SlatePhase } from "@/lib/slateGroups";
import { gamesOnNight, seasonTeams, slateGroupsForTeams, teamNights, teamsByRecord, teamsMatching } from "@/lib/slateTeams";
import { useStampStudio } from "../studioParams";
import { DateMenuBar, NightLogos, TeamResults } from "./DateTeamFilter";
import { DateSlatePreview } from "./DateSlatePreview";
import { useStudioGames, useStudioRecords } from "./StudioGames";

/** The date control. A phase and a month, then only that month's nights. A team search narrows them. */
export function StudioDateMenu({ dates, selectedDate, onSelectDate, className }: { dates: readonly SlateDate[]; selectedDate: string | null; onSelectDate: (date: string) => void; className?: string }) {
  const games = useStudioGames();
  const records = useStudioRecords();
  const pathname = usePathname();
  const teamId = useSearchParams().get("team");
  const stamp = useStampStudio();
  const league = pathname.split("/")[1] ?? "";
  const tonight = dates.find((entry) => entry.isToday)?.date ?? null;
  const clubs = seasonTeams(games);
  const ranked = teamsByRecord(clubs, records);
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [browsing, setBrowsing] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const chosen = teamIds.flatMap((id) => {
    const team = clubs.find((item) => item.id === id);
    return team ? [team] : [];
  });
  const nights = teamIds.length > 0 ? teamNights(games, chosen.map((team) => team.id)) : null;
  const sections = slateGroupsForTeams(dates, games, chosen.map((team) => team.id));
  const phases = slatePhases(sections);
  const selected = dates.find((entry) => entry.date === selectedDate);
  const selectedGroup = sections.find((section) => section.dates.some((entry) => entry.date === selectedDate))?.id ?? null;
  const [view, setView] = useState<{ phaseId: string; monthId: string } | null>(null);
  const [forDate, setForDate] = useState(selectedDate);
  if (selectedDate !== forDate) {
    setForDate(selectedDate);
    setView(null);
  }
  const anchorGroup = sections.find((section) => section.dates.some((entry) => entry.date === tonight))?.id ?? selectedGroup;
  const homePhase = phases.find((phase) => phase.months.some((month) => month.id === anchorGroup)) ?? phases[0] ?? null;
  const phase = phases.find((item) => item.id === view?.phaseId) ?? homePhase;
  const month = phase?.months.find((item) => item.id === view?.monthId) ?? phase?.months.find((item) => item.id === anchorGroup) ?? phase?.months[0] ?? null;
  const shown = sections.find((section) => section.id === month?.id);
  const listedAnchor =
    month?.id === anchorGroup
      ? (shown?.dates.find((entry) => entry.date === tonight)?.date ??
        shown?.dates.find((entry) => tonight !== null && entry.date >= tonight)?.date ??
        shown?.dates.at(-1)?.date ??
        null)
      : null;
  const searching = query.trim().length > 0;
  const listed = teamsMatching(browsing ? ranked : clubs, query);
  const teamList = browsing && !searching ? ranked : listed;
  // Games and a team already hold the whole season, so a night only changes the address.
  // Players, Leaders and Matchup load that night with the page, so the night stays a link.
  const loaded = seasonAlreadyOnPage(pathname);
  const options = (shown?.dates ?? []).map((entry) => {
    const playing = nights?.get(entry.date) ?? [];
    return {
      value: entry.date,
      href: loaded ? undefined : stamp(nightHref(pathname, league, tonight !== null && entry.date === tonight ? undefined : entry.date, teamId)),
      label: formatSlateDate(entry),
      detail: playing.length > 0 ? <NightLogos teams={playing} /> : formatGameCount(entry),
      name: playing.length > 0 ? `${formatSlateDate(entry)}, ${playing.map((team) => team.abbr).join(", ")}` : undefined,
    };
  });
  const nightsOpen = !(searching || browsing) && !(chosen.length > 0 && phases.length === 0);
  const hoveredNight = nightsOpen && hovered ? options.find((option) => option.value === hovered) : undefined;
  const slate = hoveredNight ? gamesOnNight(games, hoveredNight.value) : [];
  const showNights = () => {
    setBrowsing(false);
    setQuery("");
  };
  const showPhase = (next: SlatePhase) => {
    const picked = next.months.find((item) => item.id === selectedGroup) ?? next.months[0];
    if (picked) setView({ phaseId: next.id, monthId: picked.id });
    showNights();
  };
  const toggleTeam = (team: Team) => {
    const has = teamIds.includes(team.id);
    setTeamIds(has ? teamIds.filter((id) => id !== team.id) : [...teamIds, team.id]);
    if (!has) setQuery("");
  };
  return (
    <ChoiceMenu
      label="Choose a date"
      options={options}
      value={selectedDate}
      pin={listedAnchor}
      onSelect={onSelectDate}
      onHighlight={nightsOpen ? setHovered : undefined}
      aside={hoveredNight && slate.length > 0 ? <DateSlatePreview label={hoveredNight.label} games={slate} onLeave={() => setHovered(null)} /> : undefined}
      onOpenChange={(open) => {
        setHovered(null);
        if (open) {
          setView(null);
          setQuery("");
          setBrowsing(false);
        }
      }}
      jumpBar={(roomy) => (
        <DateMenuBar
          roomy={roomy}
          query={query}
          onQuery={setQuery}
          browsing={browsing}
          onBrowse={() => setBrowsing((current) => !current)}
          teams={chosen}
          onRemove={(id) => setTeamIds((current) => current.filter((item) => item !== id))}
          phases={phases}
          phaseId={phase?.id ?? null}
          monthId={month?.id ?? null}
          onPhase={showPhase}
          onMonth={(monthId) => {
            if (phase) setView({ phaseId: phase.id, monthId });
            showNights();
          }}
        />
      )}
      body={
        searching || browsing
          ? (roomy) => <TeamResults teams={teamList} chosen={new Set(teamIds)} roomy={roomy} onToggle={toggleTeam} />
          : chosen.length > 0 && phases.length === 0
            ? () => <p className="px-3 py-6 text-center text-label text-fg-muted">No games for these teams.</p>
            : undefined
      }
      menuClassName="h-[26rem] max-h-[calc(100dvh-5rem)] w-[22rem]"
      sheetSize="full"
      className={className}
    >
      <span className="text-body font-semibold">{selected ? formatSlateDate(selected) : selectedDate ? formatWeekdayDate(selectedDate) : "Date"}</span>
    </ChoiceMenu>
  );
}

/** Games is the studio root. A team page holds that club's season. Both can change night without a new page. */
function seasonAlreadyOnPage(pathname: string): boolean {
  const path = pathname.replace(/\/$/, "");
  return path.endsWith("/studio") || path.includes("/studio/team");
}

/** The night's address on the page that is open. The page's default night is left out. */
export function nightHref(pathname: string, league: string, date: string | undefined, teamId: string | null): string {
  if (pathname.includes("/studio/players")) return routes.studioPlayers(league, undefined, date);
  if (pathname.includes("/studio/leaders")) return routes.studioLeaders(league, date);
  if (pathname.includes("/studio/matchup")) return routes.studioMatchup(league, undefined, date);
  if (pathname.includes("/studio/map")) return routes.studioMap(league, date);
  if (pathname.includes("/studio/team") && teamId) return routes.studioTeam(league, teamId, date ? { date } : undefined);
  return routes.studioGames(league, date);
}
