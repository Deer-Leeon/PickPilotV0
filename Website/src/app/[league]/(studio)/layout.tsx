import { Suspense, type ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import { notFound } from "next/navigation";
import { PreviewCover } from "@/components/preview/PreviewChrome";
import { PanelBootScript } from "@/components/shell/PanelBootScript";
import { getLeague, getLeagues, getSlate, getSlateDates, getSportsbooks } from "@/data/repository";
import { StudioShell } from "@/features/studio/shell/StudioShell";
import { StudioTheme, StudioThemeFrame } from "@/features/studio/shell/StudioTheme";
import { StudioFrameSkeleton } from "@/features/studio/shell/StudioSkeletons";
import { STUDIO_CHROME } from "@/lib/appColors";
import { DEFAULT_LEAGUE } from "@/lib/routes";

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
  return [{ league: DEFAULT_LEAGUE }];
}

type Params = Promise<Record<string, string>>;

/**
 * The studio fills the viewport with its own frame, theme and headline face.
 * The frame is rendered here so it stays put between Studio pages.
 * `standouts` is the `@standouts` parallel route: one route per Studio page.
 */
export default function StudioLayout({ children, standouts, params }: { children: ReactNode; standouts: ReactNode; params: Params }) {
  return (
    // The theme reads the color from the URL, so it sits under Suspense.
    // `overflow-clip` (unlike hidden) cannot be scrolled by focus or scrollIntoView.
    <>
      <PanelBootScript />
      <Suspense
        fallback={
          <StudioThemeFrame fontVariable={studioDisplay.variable} className="studio-original">
            <StudioFrameSkeleton />
          </StudioThemeFrame>
        }
      >
        <StudioTheme fontVariable={studioDisplay.variable}>
          <StudioFrame params={params} standOuts={standouts}>
            {children}
          </StudioFrame>
          <PreviewCover />
        </StudioTheme>
      </Suspense>
    </>
  );
}

async function StudioFrame({ params, standOuts, children }: { params: Params; standOuts: ReactNode; children: ReactNode }) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [leagues, dates, books] = await Promise.all([getLeagues(), getSlateDates(league.id), getSportsbooks(league.id)]);
  const slates = await Promise.all(dates.map((entry) => getSlate(league.id, entry.date)));
  return (
    <StudioShell league={league} leagues={leagues} dates={dates} games={slates.flat()} books={books} standOuts={standOuts}>
      {children}
    </StudioShell>
  );
}
