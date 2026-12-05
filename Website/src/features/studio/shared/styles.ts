/**
 * Studio's recurring treatments, built only from theme tokens. The headline
 * face (Barlow Condensed) is for page and card titles and team names; player
 * names, numbers, labels and controls use the app's Inter.
 */

/** The page's one title. */
export const pageTitle = "font-display text-headline font-bold tracking-tight uppercase";

/** A section of a long page, over its cards. */
export const groupTitle = "font-display text-headline font-bold tracking-tight uppercase text-fg";

/** A card's title. */
export const sectionTitle = "font-display text-title font-bold tracking-tight uppercase";

/** A team name in the headline face. */
export const teamName = "font-display text-title font-bold tracking-tight";

/** A card. Set apart from the page by its shade, never an outline. */
export const card = "rounded-xl bg-card";

/** The matchup's one surface, lighter than the page, so the sections stay one piece as it scrolls. */
export const surface = "rounded-2xl bg-card";

/** A module on that surface. One step lighter, so it still reads as its own block. */
export const nested = "rounded-xl bg-raised";

/** The small label over a column or a group of controls. Sentence case. */
export const fieldLabel = "text-caption font-medium text-fg-subtle";

/** A row inside a card that should read as its own item. */
export const insetRow = "rounded-lg bg-raised";
