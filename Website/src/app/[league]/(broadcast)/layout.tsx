import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { PreviewCover } from "@/components/preview/PreviewChrome";
import { PanelBootScript } from "@/components/shell/PanelBootScript";
import { getLeague, getSlate, getSlateDates, getSportsbooks } from "@/data/repository";
import { BroadcastShell } from "@/features/broadcast/shell/BroadcastShell";
import { BroadcastTheme, BroadcastThemeFrame } from "@/features/broadcast/shell/BroadcastTheme";
import { BroadcastFrameSkeleton } from "@/features/broadcast/shell/BroadcastSkeletons";
import { DEFAULT_LEAGUE } from "@/lib/routes";

/** Leagues built ahead of time. The original app and Studio declare the same list. */
export function generateStaticParams() {
  return [{ league: DEFAULT_LEAGUE }];
}

type Params = Promise<Record<string, string>>;

/**
 * Broadcast fills the viewport with its own frame and theme. The frame is
 * rendered here so it stays put between Broadcast pages.
 * `standouts` is the `@standouts` parallel route: one route per Broadcast page.
 */
export default function BroadcastLayout({ children, standouts, params }: { children: ReactNode; standouts: ReactNode; params: Params }) {
  return (
    <>
      <PanelBootScript />
      <Suspense
        fallback={
          <BroadcastThemeFrame className="broadcast-original">
            <BroadcastFrameSkeleton />
          </BroadcastThemeFrame>
        }
      >
        <BroadcastTheme>
          <Suspense fallback={<BroadcastFrameSkeleton />}>
            <BroadcastFrame params={params} standOuts={standouts}>
              {children}
            </BroadcastFrame>
          </Suspense>
          <PreviewCover />
        </BroadcastTheme>
      </Suspense>
    </>
  );
}

async function BroadcastFrame({ params, standOuts, children }: { params: Params; standOuts: ReactNode; children: ReactNode }) {
  const { league: leagueId } = await params;
  const league = await getLeague(leagueId);
  if (!league) notFound();
  const [dates, books] = await Promise.all([getSlateDates(league.id), getSportsbooks(league.id)]);
  const slates = await Promise.all(dates.map((entry) => getSlate(league.id, entry.date)));
  return (
    <BroadcastShell league={league} dates={dates} games={slates.flat()} books={books} standOuts={standOuts}>
      {children}
    </BroadcastShell>
  );
}
