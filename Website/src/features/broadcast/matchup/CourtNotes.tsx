import type { TeamWindowProfile } from "@/data/types";
import { courtCallouts } from "@/lib/research/broadcast/courtCallouts";

interface CourtNotesProps {
  awayAbbr: string;
  homeAbbr: string;
  away: TeamWindowProfile;
  home: TeamWindowProfile;
}

/** The four season-rank notes, under the court: the away team's on the left, the home team's on the right. */
export function CourtNotes({ awayAbbr, homeAbbr, away, home }: CourtNotesProps) {
  const notes = courtCallouts(awayAbbr, homeAbbr, away, home).filter((note) => note.text);
  const side = (prefix: "away" | "home") => notes.filter((note) => note.id.startsWith(prefix));
  return (
    <div className="flex flex-wrap justify-between gap-2">
      {(["away", "home"] as const).map((prefix) => (
        <ul key={prefix} className={prefix === "home" ? "flex flex-wrap justify-end gap-1.5" : "flex flex-wrap gap-1.5"}>
          {side(prefix).map((note) => (
            <li key={note.id} className="rounded-full bg-inset px-2.5 py-1 text-label text-fg tabular-nums">
              {note.text}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
