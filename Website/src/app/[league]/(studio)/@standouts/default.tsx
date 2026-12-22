import { StandOutList } from "@/components/ui/StandOutList";

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/**
 * Shown in Studio's side panel for any URL that has no stand-outs route of
 * its own. Next.js needs this file: without it, a full page load of such a
 * URL would be a 404 for the whole page.
 */
export default function StudioStandOutsDefault() {
  return <StandOutList items={[]} />;
}
