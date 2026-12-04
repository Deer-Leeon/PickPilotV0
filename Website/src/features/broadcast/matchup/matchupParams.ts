"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { BROADCAST_MATCHUP_DEFAULTS, GAME_SECTIONS, ROTATIONS, type GameSection, type Rotation } from "@/lib/routes";

const keys = {
  game: parseAsString,
  section: parseAsStringLiteral(GAME_SECTIONS).withDefault(BROADCAST_MATCHUP_DEFAULTS.section),
  rotation: parseAsStringLiteral(ROTATIONS).withDefault(BROADCAST_MATCHUP_DEFAULTS.rotation),
};

/**
 * The matchup's shareable state: the game, the section in front and the
 * lineups' rotation. Defaults stay out of the URL, and the section and
 * rotation carry over when the game changes.
 */
export function useMatchupParams() {
  const [params, setParams] = useQueryStates(keys);
  return {
    gameId: params.game,
    section: params.section,
    rotation: params.rotation,
    setGameId: (game: string | null) => void setParams({ game }),
    setSection: (section: GameSection) => void setParams({ section }),
    setRotation: (rotation: Rotation) => void setParams({ rotation }),
  };
}
