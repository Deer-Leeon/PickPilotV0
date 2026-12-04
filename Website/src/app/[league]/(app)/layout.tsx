import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { PreviewCover } from "@/components/preview/PreviewChrome";
import { AppShell } from "@/components/shell/AppShell";
import { PanelBootScript } from "@/components/shell/PanelBootScript";
import { ClassicTheme, ClassicThemeFrame } from "@/components/shell/ClassicTheme";
import { getLeague, getNavIndex, getSportsbooks } from "@/data/repository";
import { DEFAULT_LEAGUE } from "@/lib/routes";

/** Leagues that are built ahead of time. Add a league here when it has data. */
export function generateStaticParams() {
  return [{ league: DEFAULT_LEAGUE }];
}

type Params = Promise<Record<string, string>>;

/**
 * `standOuts` is the `@standouts` parallel route: for every page URL it holds
 * a second route that loads what stands out on that page, and the shell shows
 * it in the side panel.
 */
export default function LeagueLayout({
  children,
  standouts,
  params,
}: {
  children: ReactNode;
  standouts: ReactNode;
  params: Params;
}) {
  return (
    <>
      <PanelBootScript />
      <Suspense
        fallback={
          <ClassicThemeFrame>
            <div className="h-full bg-canvas" />
          </ClassicThemeFrame>
        }
      >
        <ClassicTheme>
          <Suspense fallback={<div className="h-full bg-canvas" />}>
            <LeagueShell params={params} standOuts={standouts}>
              {children}
            </LeagueShell>
          </Suspense>
          <PreviewCover />
        </ClassicTheme>
      </Suspense>
    </>
  );
}

async function LeagueShell({ params, standOuts, children }: { params: Params; standOuts: ReactNode; children: ReactNode }) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [nav, books] = await Promise.all([getNavIndex(league.id), getSportsbooks(league.id)]);

  return (
    <AppShell league={league} nav={nav} books={books} standOuts={standOuts}>
      {children}
    </AppShell>
  );
}
