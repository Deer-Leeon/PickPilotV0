/**
 * Studio's Original colours where CSS cannot reach: the browser bar before the
 * page has run, and the installed app's manifest. They copy `.studio-original`
 * in globals.css (`appColors.test.ts` keeps them equal); everywhere else uses the tokens.
 */

/** The top bar and tab bar (`--color-panel`). */
export const STUDIO_CHROME = "#0e1016";

/** The page behind everything (`--color-canvas`), and the splash while the installed app opens. */
export const STUDIO_FIELD = "#09090b";
