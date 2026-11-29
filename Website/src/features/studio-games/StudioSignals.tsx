import Link from "next/link";
import type { TeamWindowProfile } from "@/data/types";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { schemeEdges } from "./matchupSignals";
import { studioDisplay } from "./StudioParts";

const title = cn(studioDisplay, "text-[14px] leading-none font-bold tracking-[0.08em] text-warm uppercase");

/** The widest offense-versus-defense rank gaps, each opening Prop Studio. */
export function SchemeCard({
  league,
  date,
  away,
  home,
  awayAbbr,
  homeAbbr,
  awayColor,
  homeColor,
}: {
  league: string;
  date?: string;
  away: TeamWindowProfile;
  home: TeamWindowProfile;
  awayAbbr: string;
  homeAbbr: string;
  awayColor: string;
  homeColor: string;
}) {
  const edges = schemeEdges(away, home, awayAbbr, homeAbbr);
  if (edges.length === 0) return null;
  const href = routes.studioPlayers(league, undefined, date);
  return (
    <section className="h-full rounded-xl border border-white/[0.08] bg-[#131720] p-4">
      <h3 className={title}>Key scheme edges</h3>
      <ul className="mt-2">
        {edges.map((edge) => (
          <li key={edge.text} className="flex items-center justify-between gap-3 border-b border-white/[0.06] py-2 text-xs text-zinc-200 last:border-0">
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: edge.side === "home" ? homeColor : awayColor }} />
              <span className="tabular-nums">{edge.text}</span>
            </span>
            <Link href={href} className="shrink-0 text-[11px] text-warm-muted hover:text-white">
              Prop Studio ↗
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
