import { ImageResponse } from "next/og";

/** The home-screen icon's tile and arrow: the favicon's mark (`app/icon.svg`) drawn to the edge, since the phone rounds the corners itself. */
const TILE = "#12141b";
const ARROW = "#34d399";

/**
 * The PickPilot mark as a square PNG. `maskable` shrinks the arrow into the
 * middle 60%, the part every launcher shape keeps.
 */
export function appIconResponse(size: number, { maskable = false }: { maskable?: boolean } = {}): ImageResponse {
  const arrow = Math.round(size * (maskable ? 0.6 : 0.8));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: TILE }}>
        <svg width={arrow} height={arrow} viewBox="4 4 24 24">
          <path d="M7 21l6-6 4 4 8-8M18 11h7v7" fill="none" stroke={ARROW} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
