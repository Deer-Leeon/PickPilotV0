import { cn } from "@/lib/cn";
import type { GameRoster, TeamWindowProfile } from "@/data/types";
import { CourtLineupTokens, type CourtHover } from "./CourtLineupTokens";
import { courtCallouts } from "./courtCallouts";
import type { SelectedDuel } from "./duel";

interface TacticalCourtProps {
  awayAbbr: string;
  homeAbbr: string;
  away: TeamWindowProfile;
  home: TeamWindowProfile;
  awayRoster: GameRoster;
  homeRoster: GameRoster;
  notesVisible: boolean;
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
}

const NOTES: Record<string, string> = {
  "away-three": "top-3 left-4",
  "away-reb": "bottom-3 left-4",
  "home-defense": "top-3 right-4",
  "home-pace": "bottom-3 right-4",
};

/** A top-down court. The four notes are the season ranks already on the matchup. */
export function TacticalCourt({
  awayAbbr,
  homeAbbr,
  away,
  home,
  awayRoster,
  homeRoster,
  notesVisible,
  selected,
  hovered,
  onSelect,
  onHover,
}: TacticalCourtProps) {
  const notes = courtCallouts(awayAbbr, homeAbbr, away, home);

  return (
    <div className="relative grid h-full min-h-64 w-full place-items-center @container">
      <div className="relative mx-auto aspect-[940/500] h-[min(100cqh,calc(100cqw*500/940))] w-[min(100cqw,calc(100cqh*940/500))]">
        <svg viewBox="0 0 940 500" className="h-full w-full" role="img" aria-label={`${awayAbbr} at ${homeAbbr} court`}>
          <defs>
            <radialGradient id="court-spot" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="70%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            <radialGradient id="away-glow" cx="28%" cy="50%" r="42%">
              <stop offset="0%" stopColor={notesVisible ? "rgba(245,158,11,0.28)" : "rgba(245,158,11,0.55)"} />
              <stop offset="70%" stopColor="rgba(245,158,11,0)" />
            </radialGradient>
            <radialGradient id="home-glow" cx="72%" cy="50%" r="42%">
              <stop offset="0%" stopColor={notesVisible ? "rgba(16,185,129,0.22)" : "rgba(16,185,129,0.5)"} />
              <stop offset="70%" stopColor="rgba(16,185,129,0)" />
            </radialGradient>
          </defs>
          <rect width="940" height="500" fill="#0B0D10" />
          <rect width="940" height="500" fill="url(#court-spot)" />
          <rect x="70" y="40" width="800" height="420" rx="6" fill="#12161F" />
          <rect x="70" y="40" width="400" height="420" fill="url(#away-glow)" />
          <rect x="470" y="40" width="400" height="420" fill="url(#home-glow)" />
          <g fill="none" stroke="#334155" strokeWidth="2">
            <rect x="70" y="40" width="800" height="420" rx="6" />
            <circle cx="232" cy="250" r="60" />
            <circle cx="708" cy="250" r="60" />
            <path d="M70 78 Q250 250 70 422" />
            <path d="M870 78 Q690 250 870 422" />
          </g>
          <g fill="none" stroke="#475569" strokeWidth="2">
            <line x1="470" y1="40" x2="470" y2="460" />
            <circle cx="470" cy="250" r="60" />
            <rect x="70" y="142" width="162" height="216" />
            <rect x="708" y="142" width="162" height="216" />
          </g>
        </svg>
        <CourtLineupTokens away={awayRoster} home={homeRoster} selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} />
        {notes.map((note) => (
          <p
            key={note.id}
            className={cn(
              "absolute z-20 rounded-full border border-white/15 bg-[#0B0D10]/90 px-2.5 py-1 font-mono text-[11px] text-warm transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
              notesVisible ? "opacity-100" : "pointer-events-none opacity-0",
              NOTES[note.id],
            )}
          >
            {note.text}
          </p>
        ))}
      </div>
    </div>
  );
}
