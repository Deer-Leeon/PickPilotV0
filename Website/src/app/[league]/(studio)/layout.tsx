import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { PreviewCover } from "@/components/preview/PreviewChrome";
import { ClearFiltersScript } from "@/components/research/prop/ClearFiltersScript";
import { PanelBootScript } from "@/components/shell/PanelBootScript";
import { SectionFollowScript } from "@/components/ui/SectionFollowScript";
import { getClubRecords, getLeague, getLeagues, getNightVersions, getRealSlateDates, getShellSeason, getSportsbooks, getStudioPulse } from "@/data/repository";
import { readPublicSupabaseEnv } from "@/data/supabaseEnv";
import { NightVersions } from "@/features/studio/players/NightVersions";
import { DataPulseProvider } from "@/features/studio/shared/DataPulseProvider";
import { DataRevisionListener } from "@/features/studio/shell/DataRevisionListener";
import { StudioFrameGate } from "@/features/studio/shell/StudioFrameGate";
import { StudioShell } from "@/features/studio/shell/StudioShell";
import { StudioTheme, StudioThemeFrame } from "@/features/studio/shell/StudioTheme";
import { StudioFrameSkeleton } from "@/features/studio/shell/StudioSkeletons";
import { STUDIO_CHROME } from "@/lib/appColors";
import { localWorkbench } from "@/lib/localWorkbench";
import { DEFAULT_LEAGUE, routes } from "@/lib/routes";

/** Headlines and team names only. Text and numbers use the app's Inter. */
const studioDisplay = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-studio-display",
  display: "swap",
});

/** Added to the home screen, Studio opens full screen with the status bar over its top bar, which pads itself (`pt-safe`). */
export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "PickPilot", statusBarStyle: "black-translucent" },
};

/** The browser bar takes the top bar's colour. `StudioTheme` updates it for Harbor once the page runs. */
export const viewport: Viewport = { themeColor: STUDIO_CHROME };

/** Leagues built ahead of time. The original app and the broadcast declare the same list. */
export function generateStaticParams() {
  return [{ league: DEFAULT_LEAGUE }, { league: "cbb" }];
}

/** The frame reads today's slate and the host on each request, so this layout is allowed to block. */
export const instant = false;

type Params = Promise<Record<string, string>>;

/**
 * The studio fills the viewport with its own frame, theme and headline face.
 * The frame is rendered here so it stays put between Studio pages.
 * `standouts` is the `@standouts` parallel route: one route per Studio page.
 * `rail` is the side card's resting list: top performers on Players, standings on Matchup, and empty on every other page.
 */
export default function StudioLayout({ children, standouts, rail, params }: { children: ReactNode; standouts: ReactNode; rail: ReactNode; params: Params }) {
  return (
    // The theme reads the color from the URL, so it sits under Suspense.
    // The skeleton is the first paint. After that the shell stays up, and the
    // page on screen is replaced only once the next one has loaded.
    // `overflow-clip` (unlike hidden) cannot be scrolled by focus or scrollIntoView.
    <>
      <PanelBootScript />
      <SectionFollowScript />
      <ClearFiltersScript />
      <StudioFrameGate
        fallback={
          <StudioThemeFrame fontVariable={studioDisplay.variable} className="studio-original">
            <StudioFrameSkeleton />
          </StudioThemeFrame>
        }
      >
        <StudioTheme fontVariable={studioDisplay.variable}>
          <StudioFrame params={params} standOuts={standouts} rail={rail}>
            {children}
          </StudioFrame>
          <PreviewCover />
        </StudioTheme>
      </StudioFrameGate>
    </>
  );
}

async function StudioFrame({ params, standOuts, rail, children }: { params: Params; standOuts: ReactNode; rail: ReactNode; children: ReactNode }) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [leagues, books, dates, season, records, host, pulse, versions] = await Promise.all([
    getLeagues(),
    getSportsbooks(league.id),
    getRealSlateDates(league.id),
    getShellSeason(league.id),
    getClubRecords(league.id),
    headers().then((value) => value.get("host")),
    getStudioPulse(league.id),
    getNightVersions(league.id),
  ]);
  const mockupsHref = localWorkbench(host) && league.id === "nba" ? routes.studioMockups(league.id) : null;
  const live = readPublicSupabaseEnv();
  return (
    <DataPulseProvider initial={pulse}>
      <NightVersions versions={versions} />
      {live && (league.id === "nba" || league.id === "cbb") ? <DataRevisionListener league={league.id} url={live.url} anonKey={live.anonKey} revision={pulse.revision} /> : null}
      <StudioShell
        league={league}
        leagues={leagues}
        dates={dates}
        season={season}
        records={records}
        revision={pulse.revision}
        books={books}
        standOuts={standOuts}
        rail={rail}
        mockupsHref={mockupsHref}
      >
        {children}
      </StudioShell>
    </DataPulseProvider>
  );
}
