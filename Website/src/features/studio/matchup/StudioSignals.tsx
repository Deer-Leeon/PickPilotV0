import Link from "next/link";
import type { TeamWindowProfile } from "@/data/types";
import { routes } from "@/lib/routes";
import { schemeEdges } from "@/lib/research/studio/matchupSignals";
import { card, sectionTitle } from "../shared/styles";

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
    <section className={`${card} h-full p-5`}>
      <h3 className={sectionTitle}>Biggest scheme edges</h3>
      <ul className="mt-3 space-y-2">
        {edges.map((edge) => (
          <li key={edge.text} className="flex items-center justify-between gap-3 rounded-lg bg-inset px-3 py-2 text-body text-fg-soft">
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: edge.side === "home" ? homeColor : awayColor }} />
              <span className="tabular-nums">{edge.text}</span>
            </span>
            <Link href={href} className="shrink-0 text-label font-medium text-accent-fg hover:underline">
              Find props →
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
