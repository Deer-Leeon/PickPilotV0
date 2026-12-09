import type { MetadataRoute } from "next";
import { STUDIO_CHROME, STUDIO_FIELD } from "@/lib/appColors";
import { DEFAULT_LEAGUE, routes } from "@/lib/routes";

/** Added to the home screen, PickPilot opens on Studio's Games, full screen, in Studio's colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PickPilot",
    short_name: "PickPilot",
    description: "Research tonight's games, lines and player props.",
    start_url: routes.studioGames(DEFAULT_LEAGUE),
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: STUDIO_FIELD,
    theme_color: STUDIO_CHROME,
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icon/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
