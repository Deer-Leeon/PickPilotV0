import type { GameRoster } from "@/data/types";
import { withAlpha } from "@/lib/color";
import { CourtLineupTokens, type CourtHover } from "./CourtLineupTokens";
import type { SelectedDuel } from "@/lib/research/broadcast/duel";

interface TacticalCourtProps {
  awayAbbr: string;
  homeAbbr: string;
  awayRoster: GameRoster;
  homeRoster: GameRoster;
  /** The halves glow brighter while no duel is open. */
  notesVisible: boolean;
  /** Lines and players only, with no filled ground behind the court. */
  bare?: boolean;
  selected: SelectedDuel | null;
  hovered: CourtHover | null;
  onSelect: (selection: SelectedDuel) => void;
  onHover: (hover: CourtHover | null) => void;
  /** The duel a starter opens, shared by the two players at that spot. */
  duelId?: (index: number) => string;
  /**
   * The caller lists the duels beside the court below 448px of the `court`
   * container, so there the starters are drawn as headshots only.
   */
  listBelow?: boolean;
}

/** A top-down court with the ten starters on it, as large as its box allows. The court is a container, so the tokens size to it. */
export function TacticalCourt({
  awayAbbr,
  homeAbbr,
  awayRoster,
  homeRoster,
  notesVisible,
  bare = false,
  selected,
  hovered,
  onSelect,
  onHover,
  duelId,
  listBelow = false,
}: TacticalCourtProps) {
  const awayGlow = `away-glow-${awayAbbr}`;
  const homeGlow = `home-glow-${homeAbbr}`;
  const strength = notesVisible ? 0.28 : 0.55;
  return (
    <div className="relative grid h-full w-full place-items-center @container/court">
      <div className="@container relative mx-auto aspect-[940/500] h-[min(100cqh,calc(100cqw*500/940))] w-[min(100cqw,calc(100cqh*940/500))]">
        <svg viewBox="0 0 940 500" className="pointer-events-none h-full w-full" role="img" aria-label={`${awayAbbr} at ${homeAbbr} court`}>
          <defs>
            <radialGradient id="court-spot" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="70%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            <radialGradient id={awayGlow} cx="28%" cy="50%" r="42%">
              <stop offset="0%" stopColor={withAlpha(awayRoster.team.color, strength)} />
              <stop offset="70%" stopColor={withAlpha(awayRoster.team.color, 0)} />
            </radialGradient>
            <radialGradient id={homeGlow} cx="72%" cy="50%" r="42%">
              <stop offset="0%" stopColor={withAlpha(homeRoster.team.color, strength)} />
              <stop offset="70%" stopColor={withAlpha(homeRoster.team.color, 0)} />
            </radialGradient>
          </defs>
          {bare ? null : (
            <>
              <rect width="940" height="500" className="fill-stage" />
              <rect width="940" height="500" fill="url(#court-spot)" />
              <rect x="70" y="40" width="800" height="420" rx="6" fill="#12161F" />
            </>
          )}
          <rect x="70" y="40" width="400" height="420" fill={`url(#${awayGlow})`} />
          <rect x="470" y="40" width="400" height="420" fill={`url(#${homeGlow})`} />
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
        {listBelow ? (
          <>
            <div className="@md/court:hidden">
              <CourtLineupTokens still away={awayRoster} home={homeRoster} selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} />
            </div>
            <div className="pointer-events-none absolute inset-0 z-40 hidden @md/court:block">
              <CourtLineupTokens away={awayRoster} home={homeRoster} selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} duelId={duelId} />
            </div>
          </>
        ) : (
          <CourtLineupTokens away={awayRoster} home={homeRoster} selected={selected} hovered={hovered} onSelect={onSelect} onHover={onHover} duelId={duelId} />
        )}
      </div>
    </div>
  );
}
