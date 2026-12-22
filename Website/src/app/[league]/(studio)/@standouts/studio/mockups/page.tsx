import { StandOutList } from "@/components/ui/StandOutList";

/** The page on screen stays until this one is ready, so the route is allowed to block. */
export const instant = false;

/** Mockups has nothing to call out. The card is left off; this slot keeps the URL from 404ing. */
export default function StudioMockupsStandOuts() {
  return <StandOutList items={[]} />;
}
