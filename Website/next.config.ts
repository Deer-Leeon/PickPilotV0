import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Every page reads `.studio-files`, and falls back to the saved JSON when a
  // file is missing there and in Storage. The server reads both with a path
  // built at runtime, so tracing has to name them.
  outputFileTracingIncludes: {
    "/*": ["./.studio-files/*", "./.studio-files-cbb/*", "./src/data/fixtures/nba/*.json", "./src/data/fixtures/cbb/*.json"],
  },
  // The site is opened at localhost or 127.0.0.1. Without the host, Next
  // refuses that host's dev resources, the page paints from the server, and a
  // click is a full browser load.
  allowedDevOrigins: ["127.0.0.1", "localhost"],

  // Entry points that have no page of their own.
  async redirects() {
    return [
      // The site opens on Studio. Keep in step with DEFAULT_LEAGUE in src/lib/routes.ts.
      { source: "/", destination: "/nba/studio", permanent: false },
      { source: "/nba", destination: "/nba/studio", permanent: false },
      { source: "/cbb", destination: "/cbb/studio", permanent: false },
      // Addresses of the retired Classic and Broadcast designs open the matching Studio page.
      { source: "/:league/games", destination: "/:league/studio", permanent: false },
      { source: "/:league/games/concepts/broadcast", destination: "/:league/studio/map", permanent: false },
      { source: "/:league/games/:gameId", destination: "/:league/studio/matchup?game=:gameId", permanent: false },
      { source: "/:league/games/:gameId/lines", destination: "/:league/studio/matchup?game=:gameId&section=odds", permanent: false },
      { source: "/:league/games/:gameId/odds", destination: "/:league/studio/matchup?game=:gameId&section=odds", permanent: false },
      { source: "/:league/games/:gameId/players", destination: "/:league/studio/matchup?game=:gameId&section=lineups", permanent: false },
      { source: "/:league/games/:gameId/lineups", destination: "/:league/studio/matchup?game=:gameId&section=lineups", permanent: false },
      { source: "/:league/games/:gameId/comparison", destination: "/:league/studio/matchup?game=:gameId", permanent: false },
      { source: "/:league/games/:gameId/injuries", destination: "/:league/studio/matchup?game=:gameId&section=injuries", permanent: false },
      { source: "/:league/games/:gameId/matchup", destination: "/:league/studio/matchup?game=:gameId&section=lineups", permanent: false },
      { source: "/:league/players", destination: "/:league/studio/players", permanent: false },
      { source: "/:league/players/:playerId", destination: "/:league/studio/players?player=:playerId", permanent: false },
      { source: "/:league/leaders", destination: "/:league/studio/leaders", permanent: false },
      { source: "/:league/broadcast", destination: "/:league/studio/map", permanent: false },
      { source: "/:league/broadcast/matchup", destination: "/:league/studio/matchup", permanent: false },
      { source: "/:league/broadcast/players", destination: "/:league/studio/players", permanent: false },
      { source: "/:league/broadcast/leaders", destination: "/:league/studio/leaders", permanent: false },
      // Studio's Props tab became Players. The query string (date, game) is carried over.
      { source: "/:league/studio/props", destination: "/:league/studio/players", permanent: false },
    ];
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
