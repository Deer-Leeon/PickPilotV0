import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  // Entry points that have no page of their own.
  async redirects() {
    return [
      // The app opens on tonight's NBA games. Keep in step with DEFAULT_LEAGUE in src/lib/routes.ts.
      { source: "/", destination: "/nba/games", permanent: false },
      { source: "/:league", destination: "/:league/games", permanent: false },
      // The broadcast concept lived under Games. It is its own section now.
      { source: "/:league/games/concepts/broadcast", destination: "/:league/broadcast", permanent: false },
      // A game opens on its Odds tab. Keep in step with routes.game in src/lib/routes.ts.
      { source: "/:league/games/:gameId", destination: "/:league/games/:gameId/odds", permanent: false },
      // The game tabs were renamed. Old links land on the tab that now holds what they showed; the query is carried over.
      { source: "/:league/games/:gameId/lines", destination: "/:league/games/:gameId/odds", permanent: false },
      { source: "/:league/games/:gameId/players", destination: "/:league/games/:gameId/lineups?rotation=full", permanent: false },
      // Matchup held the lineups and the team comparison. A comparison choice in the link means it was the comparison.
      {
        source: "/:league/games/:gameId/matchup",
        has: [{ type: "query", key: "view" }],
        destination: "/:league/games/:gameId/comparison",
        permanent: false,
      },
      {
        source: "/:league/games/:gameId/matchup",
        has: [{ type: "query", key: "dir" }],
        destination: "/:league/games/:gameId/comparison",
        permanent: false,
      },
      { source: "/:league/games/:gameId/matchup", destination: "/:league/games/:gameId/lineups", permanent: false },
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
