/**
 * The public sample. Games stays readable on every style. Anything past that
 * page stays on screen, blurred, and cannot be used.
 */
export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";

export const PREVIEW_STYLES = ["classic", "broadcast", "studio"] as const;
export type PreviewStyle = (typeof PREVIEW_STYLES)[number];

/** The three Games pages. A trailing slash still counts. */
export function isPreviewGamesPath(pathname: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length !== 2) return false;
  return parts[1] === "games" || parts[1] === "broadcast" || parts[1] === "studio";
}

/** Which design a path belongs to. Classic is everything outside the other two. */
export function previewStyle(pathname: string): PreviewStyle {
  if (pathname.includes("/broadcast")) return "broadcast";
  if (pathname.includes("/studio")) return "studio";
  return "classic";
}
