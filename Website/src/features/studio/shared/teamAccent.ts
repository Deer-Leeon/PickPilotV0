import { liftForContrast } from "@/lib/color";

/** Studio's card shade. Must equal `--color-card` in the `.theme-studio` block of globals.css; a test checks it. */
export const STUDIO_CARD = "#20242B";

/** A team's stored colour, lifted only where it would disappear on a Studio card. */
export function teamAccent(team: { color: string }): string {
  return liftForContrast(team.color, STUDIO_CARD, 3);
}
