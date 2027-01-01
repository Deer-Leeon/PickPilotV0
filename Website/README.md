# PickPilot website

The PickPilot web app: NBA games, matchups, game lines, player prop research and a research slip. This is the single-file prototype (`pickpilot_nba_research_ui.html`) rebuilt as a real project, with every screen on its own route and every number computed from one set of data.

Every NBA page opens from small ready-made files, not from the database: one board per night, one research file per player per night, a few league-wide files, and one `game/{date}/{gameId}` tape per live or final game that saved plays. `npm run build` makes all of them from the saved JSON into `.studio-files/`, and each deploy carries that copy, so the site opens when Supabase is slow or down. When `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are set, a page also reads newer files from the `nba-read` Storage bucket. See [How data reaches a page](#how-data-reaches-a-page). Without those keys, and in unit tests, the same files are worked out from the saved JSON when a page asks. The phone tests read the pack that build writes from those files. College mockups stay on their local JSON. The live college save is kept on Railway under `/data/cbb` and published to the private `cbb-read` bucket. Studio college pages open from small `cbb-read/studio/` files (`shell`, `search`, `season`, `polls`, `club-totals`, one `club/{teamId}` box file per club that has a saved box, one `game/{date}/{gameId}` tape per final that saved halves or plays, and one `props/{date}` and `leaders/{date}` file per slate night), with a seed pack in `.studio-files-cbb/`. The college snapshot stays the whole-save fallback. Tests and the phone build keep reading the college seed even when keys are set.

Games, Matchup, Players, Leaders and the map read 2026-27 from `src/data/fixtures/nba/real-schedule.json` when the database keys are absent. That season is left out of the URL, and an old `?season=2025` link opens it too. 9 Dec 2026 has no games, so the slate opens on 10 Dec. A player's chart can show his 2025-26 and 2024-25 games. A matchup sample can still show his 2025-26 games. Neither year is a second slate. `scripts/pull-odds.mts` writes `src/data/fixtures/nba/real-lines.json` from one Odds API call. A game in that file shows that saved spread, moneyline and total. A game with no Odds API line uses the opening line in `real-bdl-lines.json` when one was saved: FanDuel, then DraftKings, then BetMGM, then the first other book that posted the spread, moneyline and total. A game with neither shows no price and the words "No line was saved before tip." The Matchup Odds card keeps that opening line beside the shown price when both saves exist and share a book. `scripts/pull-goat.mts` writes the lineups, box scores, the current injury list, the active roster, team averages, per-game pace, player defensive rating, player props, shot zones and tracking. A schedule row keeps the playoff flag. Restricted area and the rest of the paint stay separate zones. `node --experimental-strip-types --import ./Website/scripts/node-ts.mjs scripts/pull-goat.mts 2024` merges 2024-25 schedule, box scores, advanced stats and shot zones into those files and leaves 2025-26 and 2026-27 in place. That season has no props, lineups or live odds. `scripts/keep-current.mts` keeps those files current with the requests the clocks need, and a game in progress is saved as `live` with its score, period and clock. While a game is live, the updater stays on that game: ESPN's public scoreboard for the score, then the live tape from ESPN's summary, then one publish of both. A live tape asks ESPN for that game's summary only, and the play checkpoint keeps one page per game. Props wait until the game is over. Odds for a game that has not tipped keep saving during a live night. Those ESPN reads do not spend the BallDontLie allowance. A live BallDontLie refresh, when that is the tape source, asks only for the last page once the earlier pages are saved. On 5 requests a minute, two requests stay for the next score and tape. A final that still has no tape, or whose tape was held while live, is asked after the live work, last night first. Quiet hours may take more than one of those, still one request at a time. A live tape is replaced as new plays arrive. While an NBA game is live, a changed tape or score is published as soon as it is saved, instead of waiting 45 seconds. After the game goes final the updater pulls once more and freezes the tape. A frozen final is not requested again. It also asks for projected lineups on each scheduled date in the 7-day horizon and on the season list, because the dated feed can be empty while that list still has a five. `scripts/pull-standings.mts` writes `src/data/fixtures/nba/real-standings.json` from one BallDontLie standings call: conference rank, record, home, and road. `scripts/pull-plays.mts` writes play-by-play for every 2026-27 live game and every final that still needs a tape, onto `nbaDir()` (`/data/nba/real-plays.json` on Railway). A hand run may take `--limit N`. `--gallery` fills only the five mockup clubs' latest finals, which is what `scripts/download-current.mts` asks for. A live tape is read from ESPN's public summary. A final asks BallDontLie first, walking every page of a game; when that key cannot reach plays, it saves the same final from ESPN's public summary. The committed `src/data/fixtures/nba/real-plays.json` stays the five gallery games. `scripts/pull-cbb.mts` writes the full 2026-27 men's D-I college save from BallDontLie NCAAB GOAT onto `cbbDir()` (`/data/cbb` on Railway): teams, games with halves, box scores, conference standings, every AP poll week, latest and opening odds, and plays for every final. A refresh writes yesterday through the coming week first: scores and newly posted games, then odds, then boxes and plays for finals that still have none. Teams, standings, polls and ESPN flags take a slower turn. `scripts/pull-cbb-props.mts` then matches Odds API `basketball_ncaab` events to those games and writes `props.json`. A missing `ODDS_API_KEY` skips that pull. Public team ids stay ESPN ids. ESPN posts the neutral flag, the venue, and the AP poll publish time, and fills a feed GOAT cannot. Neutral is only the saved flag. The committed files in `src/data/fixtures/cbb/` stay the College mockups seed. Seed `games.json` carries that ESPN venue (name, city and state) so tests and the phone build can place a college night. Railway's updater runs the pull. The Mac does not. The website reads those files and does not call a vendor while someone is browsing. Matchup draws the court from five posted starters, and the player list, scoring share and samples from the box scores. Team efficiency uses the team averages and the last three and last five games; a team with no season line is left out. Players and Leaders use the saved props and the box-score log, one night at a time. A player in `real-headshots.json` has an NBA person id. NBA headshots stay off until written permission, so that player shows initials. Anyone the map misses, and a broken image, also shows initials. `scripts/map-headshots.mts` writes that map once from the public NBA roster. Grades, projected minutes, play types and shot types stay blank, because the feed does not have them. A final keeps no injury report. A game that has not started shows the saved current list. A green light sits beside each tip on the next night Games opens on: today when that day has games, otherwise the next night that does. There is no sign-in or payment yet. The database design is in [`docs/DATABASE.md`](docs/DATABASE.md). The JSON files remain the seed, and the site falls back to them when the Supabase keys are missing.

## Run it

Requires Node 20.9 or newer (built and tested on Node 22). What a second computer still has to install after `git clone` is in [`DEVICES.md`](../DEVICES.md).

```bash
npm install
npm run dev        # http://localhost:3002
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Makes the Studio files (about 30 seconds), then the production build |
| `npm run files` | Makes the Studio files alone, into `.studio-files/` and `.studio-files-cbb/` |
| `npm run start` | Serves the production build on port 3002, or on `PORT` when that is set |
| `npm run typecheck` | Generates route types, then runs TypeScript |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests (Vitest) |
| `npm run check` | Type check, lint and tests together. The bar for done on every website change. A change that can affect what a page draws or how it lays out also runs `verify` |
| `npm run verify` | `check`, then the phone tests on a fresh production build. Required when a changed file is UI, CSS, a route, `page-check.js`, `e2e/`, or site config. Data, research calculations, other scripts, tests, and docs stop at `check`. The phone tests read the saved JSON even when Supabase keys are set, and the Playwright run is capped at five minutes |
| `npm run test:phone:record` | Rewrites the phone tests' list of open problems and their screenshots |

The header shows the word PickPilot. On Studio, including the map, the top bar is one row that does not change from page to page: **Original** and **Harbor**, then **Studio** and **Broadcast**, at the right edge. **Mockups** sits to the right of Broadcast only when the site is opened on port 3002 at localhost, 127.0.0.1, or a private IP address. On any other host, including the live site and the phone tests' port 3220, that control is absent and `/nba/studio/mockups` is not found. A search for players and teams sits above the Stand Outs and slip card. An empty field lists the last few opened from here, then ten players on that night, the biggest last-five moves first. With nothing opened yet, that night's list is the whole menu. Below 1280px, where that card is a sheet, the same search opens from a button at the right of the top bar. Studio stays on the Studio page you are on. Broadcast opens the full map (`/nba/studio/map`) in Studio's type and colors. Stand Outs and the slip switch on a bar across the top of the docked card, and the card is always one of them, except on the map, where that card is left off. Every tab past Games is open.

## What is in it

| Stack | Used for |
| --- | --- |
| Next.js 16 (App Router), React 19, TypeScript | Pages, routing, server rendering |
| Tailwind CSS 4 | Styling, with the design tokens in `src/app/globals.css` |
| nuqs | Page state in the URL (stat, sample, filters, tabs) |
| Zustand | The research slip, saved in the browser |
| Radix UI | The sheets and the term explainer popover |
| Vitest | Unit tests for the research maths and the saved schedule |
| Playwright | Phone tests for Studio and the map (`e2e/phone/`) |

Charts (hit-rate bars, trend line, radar, shot map) are hand-written SVG and HTML. There is no chart library.

## Pages

The site is Studio with its map. The Classic and the first Broadcast designs are retired; their addresses redirect to the matching Studio page (below).

| URL | Screen | Prototype screen |
| --- | --- | --- |
| `/nba/studio` | Studio **Games**: an odds board, one card per game with spread, moneyline and total in shared columns. Each price is the line over the odds. Colors switches Original and Harbor. Leaving the palette off keeps Original | none |
| `/cbb/studio` | Studio **Games** for college basketball. The same odds board as the NBA, on the saved college nights. A ranked club shows its AP rank before the name. A saved neutral site says Neutral. A game with no line says so. Filters: Top 25, Has a line, Close and National TV when that night has the data, and Conference | none |
| `/nba/studio/map` | **Broadcast**: the night on a map. A thin, scrollable list of the games sits on the left, each with its odds and **Research matchup**. Clicking a row, a city, or a flight chooses that game; its card stays at the bottom center of the map. On a phone the list is the page, and **List | Map** under the header switches to the map (`?view=map`), with the chosen game's card under it. Research matchup opens Studio Matchup. The page does not scroll as a whole. Original and Harbor are Studio's | none |
| `/cbb/studio/map` | **Broadcast** for college basketball. The same list and map as the NBA. Clubs sit at campus coordinates. A home game arrives at the home campus. A saved neutral game arrives at the saved venue city. On a phone the list is first. Only the chosen game paints its states. Research matchup opens college Matchup | none |
| `/nba/studio/matchup` | Studio **Matchup**, reached from a game: a game header that stays on screen, the night strip with the headline score, then parent tabs. **Pre-game** holds Odds, Court, Lineups, Players, Scoring share, Bench and Injuries. A live game also shows **Live**, with the Game card. A final shows **Post-game** and that same Game card. The side card opens on Stand Outs, and the conference standings stay one tap away | none |
| `/cbb/studio/matchup` | Studio **Matchup** for college basketball. Pre-game holds Odds, Top 25, Venue splits, Lineups, Scoring share and Bench. A final opens Post-game with the Game card. An unfinished college game stays on Pre-game. Court, Players and Injuries stay off. A ranked club shows its AP rank before the name. A saved neutral site says Neutral. Odds shows the saved prices, with the open under each price when both saves share a book, or "No line was saved before tip." The preview quotes a win chance only when both moneyline prices exist. The side card lists the conference from finals before tip | none |
| `/nba/studio/players` | Studio **Players**: tonight when it has a saved roster, else the next night that does, else the latest one before it; then a board of that night's props with search and filters beside a column of that night's games, each expanding to its players, with a search across the league, or one player's chart with Shot zones or the game log beside that same column. A scheduled game lists each club's active roster. A live or final lists who last played for that club. A player with no line for the chosen stat still opens, on a custom line. Below a 48rem page the column is a sheet ("Choose a player" on the board, "Change player" beside a chart). A night with no roster opens the same default night. A named game with no date opens that game's night | none |
| `/cbb/studio/players` | Studio **Players** for college basketball. The night, a game, and a roster from those clubs' saved boxes. A player with a posted line draws the NBA chart, hit rate and prices. A player with no line keeps the game log and last 5, last 10 and season averages. Headshots stay initials. A night with no props stays on that log | none |
| `/nba/studio/leaders` | Studio **Leaders**: the slate's props ranked by hit rate. One grid lines up the player, the hit rate (green from 80%, amber from 60%, red below), the grade and the price, with no book mark. The whole player column opens his page. A grouped menu filters by any posted stat, and rows load 60 at a time | none |
| `/cbb/studio/leaders` | Studio **Leaders** for college basketball. Lined players with at least 8 games, 20 minutes a game, a line of at least 1.5 and a decided sample. A night with no props stays empty. A row opens that player's college page | none |
| `/nba/studio/team` | Studio **Team**, opened from search: this season's record and streak, the next or last game, a Win / Spread / Total chart, the same games in a short log, and this season's efficiency ranks for that club. The next or last game opens the matchup | none |
| `/cbb/studio/team` | Studio **Team** for college basketball, opened from search: this season's record and streak, the next or last game, a Win / Spread / Total chart, the same games in a short log, last five, efficiency from that club's saved boxes, Top 25, and venue splits. A ranked club shows its AP rank from the latest saved poll. A club with no saved box still opens, and the box figures stay blank. The next or last game opens the matchup. Search lists college clubs from the slate and college player names from the saved boxes | none |
| `/nba/studio/mockups` | **Mockups**, a local gallery for team widgets before they join a page: four groups (Pregame, Live, College, More), one widget at a time, for one player at a time. It exists only on port 3002 at localhost, loopback, or a private IP, and every other host gets not found. See [Studio mockups gallery](#studio-mockups-gallery). College mockups stay on this NBA address | none |

The browser also asks for data at `/api/{league}/revision`, `/api/{league}/search`, `/api/nba/nights/[date]/[version]`, `…/[version]/[player]` and `/api/nba/live/matchup` (`dataRoutes` in `lib/routes.ts`). A version is a file's name, so its answer is cached for good. The live Matchup answer is never kept. College uses the revision and search routes; the night files and the live Matchup route stay NBA.

An unknown game, player or team shows "Not on the slate" inside Studio's frame (`(studio)/not-found.tsx`). An unknown league or page (`/xyz/studio`, `/nba/not-a-page`) shows the site's own not-found page (`app/not-found.tsx`), with a button back to tonight's games.

**Redirects** (`next.config.ts`, all temporary, each keeping the query string):

- `/` and `/nba` go to `/nba/studio`. `/cbb` goes to `/cbb/studio`.
- Classic's addresses go to the matching Studio page: `/nba/games` to Games, a game (`/nba/games/[gameId]` and its old tabs) to Studio Matchup on the section that holds what the tab showed (`odds`, `lineups` or `injuries`), `/nba/players` and `/nba/players/[playerId]` to Studio Players (`?player=`), and `/nba/leaders` to Studio Leaders.
- The first Broadcast design's addresses go to Studio: `/nba/broadcast` and `/nba/games/concepts/broadcast` to the map, and `/nba/broadcast/matchup`, `/players` and `/leaders` to Studio's Matchup, Players and Leaders.
- Studio's old `/nba/studio/props` goes to `/nba/studio/players`.

The prototype's "VIEW" dropdown is gone. What it switched between is now a URL, so every state can be linked, bookmarked and reached with the back button:

| URL parameter | Page | Values |
| --- | --- | --- |
| `?palette=harbor` | Every Studio page and the map | Harbor colors. Original is left out |
| `?season=2025` | Every Studio page and the map | Ignored. The page opens on 2026-27 |
| `?date=2026-11-13` | Studio games | A slate date. Tonight is left out, and a night with no games is left out. Choosing a night loads that night |
| `?show=top25` | College Studio games | `top25`, `lined`, `close`, `national`, or a comma list of those. All is left out. Close and National TV apply only when that night has a posted spread or a saved national network |
| `?conf=Atlantic Coast` | College Studio games | A saved conference that plays that night. Either club matching keeps the game. No conference is left out |
| `?game=nyk-bos` | Studio matchup | The game in front. That date's first game is left out |
| `?window=l5` | Studio matchup | `h2h`, `l5`, `l10`, `l20`, `season` (omitted), `prior`: Lineups, and the form Stand Outs. Hidden on Court. L5, L10, L20 and season stay inside 2026-27. H2H counts both seasons. `prior` is 2025-26 |
| `?players=l10` | Studio matchup | The same values: the Players section, on its own. This season is left out |
| `?share=h2h` | Studio matchup | The same values: Scoring share, on its own. This season is left out |
| `?dist=reb` | Studio matchup | `pts` (omitted), `reb`, `ast`, `fg3`: the stat Scoring share splits. College also takes `fga` |
| `?team=l20` | Studio matchup | `l3`, `l5`, `l10`, `l20`, `season` (omitted), `prior`: Team comparison's sample |
| `?compare=lines` | Studio matchup | `radar` (omitted), `lines`: Team comparison's view |
| `?attack=home` | Studio matchup | `away` (omitted), `home`: whose offense Lines puts first. Swap flips it |
| `?stat=REB` | Studio matchup | `PTS` (omitted), `REB`, `AST`, `PRA`: the stat the duels and Stand Outs' form compare |
| `?rotation=full` | Studio matchup | Kept for old links. Lineups shows the starters; the bench is in Players |
| `?bench=l10` | Studio matchup | `l10`, `season` (omitted): Bench's sample |
| `?section=court` | Studio matchup | The section in view. Pre-game takes `odds` (omitted before tip), `court`, `lineups`, `players`, `share`, `bench`, `injuries`; college Pre-game takes `top25`, `splits`, `lineups`, `share`, `bench`. `game` opens Live on a live NBA game and Post-game on a final, and is left out when that is the default. A live NBA game with no section opens Live. When a scheduled game tips, the open page switches to Live. A final opens Post-game, so an old Odds or Injuries link lands there. Follows the scroll on Pre-game. An unknown value opens the default for that game. An old `comparison` value opens Odds. An old `?lineup=court` opens Court |
| `?play=` | Studio matchup | Game replay's playhead on a final. The last play is left out. A live game ignores it and stays on the latest play |
| `?shots=both` | Studio matchup | Game replay's shot club: `both`, `away`, `home`. Him is left out. An old `makes` value opens Both and Makes |
| `?result=makes` | Studio matchup | Game replay's shot result: `makes`, `misses`. All shots is left out |
| `?box=other` | Studio matchup | Game replay's box-score club. The away club is left out |
| `?five=other` | Studio matchup | College Lineups' other club, on a narrow card. The away club is left out. A wide card shows both fives |
| `?date=2026-11-13` | Studio players | A night with a saved roster. The default night (tonight, else the next with a roster, else the latest past one) is left out, and a night with no roster opens it. A night change is a history entry, so Back restores the previous night |
| `?player=josh-hart` | Studio players | The player on the chart. The best grade on the slate is left out. Choosing one swaps the chart on the page. A player change is a history entry, so Back restores the previous player and night |
| `?game=nyk-bos` | Studio players | The game expanded in the column. Leaving it out expands the open player's own game and `?game=all` (`PLAYERS_ALL_GAMES`) collapses every game beside him. With no player it also narrows the board, which is how Matchup's **Players in this game** links. An unknown game, or one with no players, counts as left out. With no date, that game's night. A game change is a history entry, so Back restores the previous view |
| `?only=1` | Studio players | Narrows the column to the expanded game (`PLAYERS_ONLY`). Every game is left out. A change is a history entry |
| `?stat=REB` | Studio players | The market on the chart, any stat in `STAT_IDS` (`lib/research/stats.ts`). A stat with no posted line opens on a custom line. His featured prop is left out. Choosing another player on the page writes the column's stat here, and the column follows it. A change is a history entry. College takes only a stat the player has posted |
| `?line=12.5` | Studio players | The custom line on a stat nobody posted, from `0.5` to `199.5` in whole steps. The starting line is left out. Another player or stat clears it |
| `?window=season` | Studio players | `l5`, `l10` (omitted), `season`, `prior`, `h2h`: the chart's sample and Stand Outs. For a player with games last season and none this one, `prior` is omitted and `l10` is written. L5, L10 and Season use the seasons Filters has on, or 26/27 on the default. `prior` is 2025-26, and choosing it draws those games. H2H is against tonight's opponent in every saved season, including 2024-25. Season, 25/26 and H2H still draw every matching game. A chip or extra season stays in `filters` beside that window. College takes `l5`, `l10` (omitted) and `season`. A lined college player also takes `h2h` |
| `?filters=s:2024,2026` | Studio players | Chart seasons and chips. 26/27 last 10 is left out. `s:2024`, `s:2025` and `s:2024,2025,2026` name the seasons that are on. An old `prior` reads as 25/26, and an old `both` as 25/26 and 26/27. `n:20` is the newest 20 matching games. An old `n:all` reads as 20. A range is `min:28~36` or `dvp:1~10`. An old `min30` reads as Minutes 30 and up, and an old `dvp10` as Position #1–10. `rw:l5`, `rw:l10` and `rw:l15` rank from that many recent games. All is left out. `with:derrick-white` keeps games he played, and `out:derrick-white` keeps games he sat. Any writes nothing. Several teammates combine |
| `?trend=min` | Studio players | `oppDef`, `min`, `fga`, `usg`: the one overlay added to the chart. None is left out |
| `?tab=log` | Studio players | `zones` (omitted), `log`: the module under the chart. A player opens on his shot zones. A lined college player opens on the game log |
| `?cat=RA` | Studio players | Any stat in `STAT_IDS`, `PTS` omitted (`PLAYERS_DEFAULT_STAT`): the stat the column shows. A change is a history entry. It carries over to the next player. With neither `?cat=` nor `?stat=`, the column follows the market the open player's chart starts on. With no player it is read as `?cats=`, and one ticked board stat is the column's too |
| `?games=bos-chi,nop-det` | Studio players | The games ticked on the board. Every game is left out. The board's keys (`PLAYERS_BOARD_DEFAULTS`) stay in the address while a player is open, and a change replaces the history entry. Another night clears `games` and `find` |
| `?cats=PTS,AST` | Studio players | The stats ticked on the board, from the same list. `PTS` is left out |
| `?sample=l20` | Studio players | `l5`, `l10` (omitted), `l15`, `l20`, `season`: the games the board's bars and hit rates cover. Opening a row writes it to `?window=`, or to `?filters=n:15` for a count the chart has no chip for |
| `?find=tatum` | Studio players | What is typed in the board's search. An empty search is left out |
| `?sort=hitRate-asc` | Studio players | `line` (omitted, biggest line first), `slate` (lineup order), `player`, `hitRate`, `def`, `grade`: the board's order. `-asc` or `-desc` reverses it. `grade` counts only when some row has a grade |
| `?q=hart` | Studio players | What is typed in the column's search, on the board and beside a player. An empty search is left out. Picking a player keeps it, without a typed stat. Picking a game or using the games menu clears it |
| `?date=2026-11-13` | Studio leaders | A slate date. Tonight is left out, and a night with no games is left out |
| `?game=nyk-bos` | Studio leaders | One game on that date. All games is left out |
| `?window=season` | Studio leaders | `l5`, `l10` (omitted), `season`: the board's sample and Stand Outs |
| `?market=PTS` | Studio leaders | `ALL` (omitted), any stat in `STAT_IDS`, or `COMBO` for the four original combos together. College takes `PTS`, `REB`, `AST`, `3PM` and `COMBO` |
| `?grade=A` | Studio leaders | Grade A only. Off is left out |
| `?date=2026-11-13` | Studio map | A slate date. Tonight is left out, and a night with no games is left out |
| `?game=nyk-bos` | Studio map | The game on the card. That date's first game is left out |
| `?view=map` | Studio map | `list` (omitted), `map`: which one a phone shows. Wider screens show both and ignore it |
| `?team=bkn` | Studio team | The club. Required. Search opens this page |
| `?market=spread` | Studio team | `spread`, `total`. Win is left out |
| `?window=l5` | Studio team | `l5`, `l10`, `l20`, `prior`, `h2h`. This season is left out. L5, L10 and L20 stay inside 2026-27. `prior` is 2025-26. `h2h` is both seasons against the next or last opponent |
| `?ranks=l5` | Studio team | `l3`, `l5`. This season's ranks are left out. Last season has no ranks |
| `?date=2026-11-13` | Studio team | The slate night, so the next-game row matches the rest of the site. Tonight is left out |
| `?group=live` | Studio mockups | `live`, `college`, `more`. Pregame is left out. The page is served only on the local workbench |
| `?widget=health` | Studio mockups | A widget in the chosen group. That group's first widget is left out |
| `?player=jayson-tatum` | Studio mockups | One of the five players in the chosen group. The first is left out. He stays selected when the widget changes. Switching to College drops an NBA id |
| `?dist=reb` | Studio mockups | `reb`, `ast`, `fg3`, `fga`. Points is left out. Scoring share's counting stat |
| `?play=12` | Studio mockups | The playhead on Game, as that play's order. The last play is left out |
| `?shots=away` | Studio mockups | `both`, `away`, `home`. Him is left out. Game's shot chart. An old `makes` value opens Both and Makes |
| `?result=makes` | Studio mockups | `makes`, `misses`. All shots is left out. Game's shot chart |
| `?box=other` | Studio mockups | Game's box score shows the club the player is not on. His club is left out |
| `?five=other` | Studio mockups | College Lineups shows the starting five of the club the player is not on. His club is left out |
| `?compare=lines` | Studio mockups | `lines`. Radar is left out. Team comparison's view |
| `?attack=home` | Studio mockups | `home`. The away offense first is left out. Whose offense Lines puts first |
| `?team=l20` | Studio mockups | `l3`, `l5`, `l10`, `l20`, `prior`. The season is left out. Team comparison's sample |
| `?window=l5` | Studio mockups | `h2h`, `l5`, `l10`, `l20`, `prior`. This season is left out. Lineups' sample, and College Lineups' sample (`prior` is NBA only) |

Default values are left out of the URL.

### Page layout

Every page fills the page area of Studio's frame (`StudioShell`'s `<main>`) from its left edge. No page sets its own maximum width or centres itself. From 1280px the side panel's column is reserved under the top bar whether or not the panel is open, so the page keeps one width. The top bar runs the full width above that column.

Because the panel takes room from the page, the screen's width does not say how wide a page is: at 1280px the page is narrower than it is at 1100px. Anything that needs a certain width to fit (two cards side by side, a full name, an extra column) asks its container instead, with Tailwind container variants such as `@3xl:grid-cols-2` on a card or section marked `@container`: Players puts its column of games beside the research from a 48rem page and its board rows on one line from a 36rem board, the Leaders rows go onto one grid row from the list's `@2xl`, and the matchup's sections pair their cards by their own width. Screen breakpoints are left for phone against desktop.

#### The side panel

Studio has one side panel (`components/shell/CollapsiblePanel.tsx`), 20rem wide on every page. It holds either the page's Stand Outs or the research slip. From 1280px its column is reserved under the top bar even while it is closed, and opening it fades the card into that room instead of narrowing the page. Stand Outs is open on a first visit, from 1280px, and the **Stand Outs** and **Slip · N** buttons open, swap or close it (`components/shell/PanelButton.tsx`, in Studio's look in `StudioPanelButtons.tsx`). Pressing the lit button closes it, pressing the other swaps it, and the × in its title row closes it and hands focus back to the button. It stays as the user left it (`components/shell/panelStore.ts`, saved as `pickpilot.panel`). A script in Studio's layout reads that choice before the first paint (`components/shell/panelBoot.ts`, rendered by `PanelBootScript.tsx`); `data-panel` on `<html>` marks it open. Adding a pick never opens it; the count in the button pulses instead. Below 1280px the panel is a sheet and the page does not narrow.

From 1280px the column also holds the search, above the card with a 16px gap. The card docks beside the page as a rounded card set apart by its shade and the space around it, never an edge. Below that it opens as a sheet, so the page never narrows on a laptop or phone. On a tablet the sheet slides in from the right; on a phone (below 640px, `hooks/useSheetSide.ts`) it rises from the bottom with rounded top corners, as tall as its content up to 85% of the screen, so a short slip stays short. Choosing a stand-out closes the sheet before the spot is lit, and so does following a link in it. Sheets load their code on first open (`components/ui/LazySheet.tsx`).

Every sheet picks its side with `useSheetSide`, so on a phone all of them rise from the bottom: the slip, Stand Outs and the player picker. A sheet scrolls as one area: its title row stays put and only the list under it moves, however many picks the slip holds.

On a phone a sheet is one component, `components/ui/BottomSheet.tsx`. `StudioShell` sets `PhoneLookProvider look="studio"` (`components/ui/phoneLook.tsx`), and `Sheet` then draws its bottom side as a `BottomSheet`. The same look gives shared controls their phone sizes below 640px: `touchClass(look, "max-sm:…")` adds the classes only under that look, so the segmented switches, Term buttons, **Research matchup**, the chart's overlay chips and the A against B buttons answer a 44px tap on a phone while every wider screen keeps their look. It has a grab handle, one title row (the title, or a `titleRow` in its place) with a 44px × close button, an optional `description` line, and a `size`: `fit` is as tall as its content up to 90% of the screen, `tall` always 90%, and `full` fills the screen. A drag down on the handle or the title row, or a pull down on the body while it is scrolled to its top, moves it with the finger; let go past 120px (or 30% of a short sheet), or with a flick, it slides away, otherwise it springs back (`hooks/useSheetDrag.ts`, with the rule in `lib/sheetDrag.ts`). Escape and the × close it too, sliding it back down, and focus goes back to what opened it. Stand Outs and the slip share one sheet whose title row is the **Stand Outs | Slip · N** switch, with the Stand Outs hint as its description (`sheetTitleRow`, `sheetDescription` and `sheetSize` on `CollapsiblePanel`); the map's slip sheet has the slip title alone. **Change player** opens a `full` sheet (`ColumnSheet`): the stat menu, the games menu and the 16px search field stay put under the title, and only the list scrolls. Below 640px the date menu opens as a `full` sheet and the game and league menus (`ChoiceMenu`) open as a `fit` sheet with 48px rows instead of a popover.

Studio dresses the card (`cardClassName`) and writes its own title row: see "Studio's frame and panel" below.

What it shows:

- **Stand Outs**: the **Positives** and **Concerns** about the page on screen, (see "Stand Outs" below). On Matchup the game's overview is a short paragraph at the top, and the findings sit under it, sized so that card does not scroll. Each one leads with the single figure that makes it stand out, so it can be read at a glance. Selecting one lights that spot on the page, then the light fades; the arrow on a row opens the research behind it. The list follows the page's URL state, so it changes with the date, the stat window, the matchup's sample and stat, the Leaders filters, on Players the market and sample, and on a team the result and the sample. In the list, green and red appear only in the small marks (the group labels and the tile behind each row's figure). The `@standouts` slot stays mounted, hidden, while the slip is showing.
- **The research slip**: the saved picks, or the empty state.

#### Rows that scroll sideways

Every row that scrolls sideways fades on the side with more to see: the crumbs, the chart, the chart's overlay chips (`OptionalChoice`) and the breakdown views use `SideScroller`; the underlined tabs (`ButtonTabs`) and the Matchup shortcuts (`SectionNav`) use the same `useScrollFades` hook (`components/ui/useScrollFades.ts`). `SideScroller` can open at its end and, with `holdEnd`, stay there when its box narrows; a row whose first column is sticky passes `fadeStart={false}`, so that column stays sharp and only the far edge fades. A row of tabs keeps the chosen one in view, clear of the fades, with `useKeepInRow` (also in `useScrollFades.ts`), which scrolls the row, never the page. Nothing in such a row may hang below it, even by 1px: the row would then take a vertical scroll gesture and the page would stand still.

#### Wrapping on a phone

- **Names wrap; they are never cut off.** A player, team or zone name breaks onto a second line (`wrap-break-word`) rather than ending in "…". So does a stand-out's subject and a slip pick's subtitle.
- **Groups wrap whole.** Where a row holds groups, such as the time and network beside **Research matchup**, each group is kept on one line and the next group starts a new one.
- **Punctuation stays with its word.** A `Term` is a button, and a line may break straight after one, so a full stop or comma that follows it goes in its `after` prop and never starts a line.

#### Stand Outs

The groups are called **Positives** and **Concerns** (`components/ui/StandOutList.tsx`). Each page keeps up to eight of each (`STAND_OUT_LIMIT` in `standOuts/standOut.ts`) and shows three, or two on Matchup so the overview and the findings fit the card; **Show N more** opens the rest of that group and **Show fewer** closes it. Changing a filter does not play the list again. A finding that is still there stays where it is, and its words update in place. One the filter drops is gone, and one it adds fades in (`standOutRows.ts`). **Show N more** stays as it was. Every finding is tied to the game or the market on screen, and every percentage or grade names its market and sample: "Over 14.5 R+A · 8 of 10 last 10", "BOS 1st Half -2.5 · covered in 9 of 12 games this season". The words come from `standOuts/wording.ts` (`samplePhrase`, `sampleRecord`, `overRecord`).

Where two pages show the same thing, they build it with the same function, so it reads the same: the Games board (`slate.ts`, `slateStandOuts`), the line records (`gameLines.ts`), the featured props (`props.ts`), recent form (`formStandOuts` in `lineups.ts`), injuries (`injuries.ts`), the zones (`splits.ts`), Leaders (`leaders.ts`, `leaderStandOuts`), a player's market (`playerMarket.ts`, `playerMarketStandOuts`, given what the page draws: `STUDIO_PLAYER_SHOWS`), and the college board, matchup and team (`collegeSlate.ts`, `collegeMatchup.ts`, `collegeTeam.ts`). `studioLists.test.ts` builds every list the side panel can show and checks that each record names its sample, has at least five games behind it, carries one short figure and points at a spot.

Every page uses the same words for the same things: **Games**, **Players**, **Leaders**; **Research matchup** and **Research player**; **Sample** (L5, L10, Season, each with its definition); **Hit rate**; **Over** and **Under**; the section names in `STUDIO_MATCHUP_SECTION_LABELS`. An action that opens a player's research is read out as "Research" and his name.

By page:

- **Games**: the line records and players ruled out that the board shows, each naming its game ("CLE @ PHI"). Selecting one lights the price or the injury chip. College Games names a ranked club and a game with no saved line, and opens that matchup.
- **Matchup**: the game's line records (main and period lines), the featured props (hit rate, or the grade when the two disagree), the duels' form on the chosen stat and sample, and injuries with the boost they give. The slot builds one list per sample and stat. A bench player's finding lights him in Players. College Matchup names a ranked club, a rest gap of two days or more, a missing line, and a Top 25 record once that sample has five games. The same college list is filed under every sample and stat.
- **Players**: for the market and sample on the chart: the hit rate, the grade, tonight's defense against his position, the zones the defense is good or bad at, recent form, a teammate who is out, and a back-to-back. A zone finding opens Shot zones. A finding about tonight lights the player header. A custom line has no findings. Turnovers and fouls leave out form, the teammate and the defense, where more would read as better. The server builds only the list for the market in the address. With no player named, the board's findings pass over players ruled out.
- **Leaders**: props that also hit in all of their last five, and props whose window rate hides a slide of three misses or more. The panel works from the same rows the board shows, so the date, game, market, sample and Grade A choice change it too (`leaders/StudioLeadersStandOuts.tsx`). Only the search box is left out.
- **Team**: the window's rate and a streak of five or more. College Team also names the hero's AP rank and a Top 25 record once that sample has five games.
- **Map**: the docked card stays off. `/studio/map` still has its `@standouts` route, with an empty list.

#### Prices

Studio's Games page is an odds board. Original and Harbor in the top bar switch the whole page, including the header, rail and Stand Outs, between those two colors. Original is the near-black field with cool text, and a chosen control is white. Harbor shifts that ladder blue, and a chosen control takes the steel accent. The same choice covers Matchup, Players, Leaders, the map, the rail, Stand Outs and any sheet. One sticky header carries the Spread, Moneyline and Total labels, and every game card uses the same column template (`StudioSlateGrid.tsx`): the three price columns have a fixed width, so they line up down the whole slate. Below a 768px card the slate stacks, each team over its three prices. A team's name has its line to itself, with the record under it. One ruled-out player is named, the one with the most minutes, and a count opens the rest, so a long list never makes one game taller than the others. The Matchup page's Odds card uses the same stacked grid on a narrow card. From a 48rem Odds card each club keeps its own spread, moneyline, and total. Each club's row adds its conference rank, home, and road from finals before this matchup. When the opening line and the latest save share a book, each price carries its open under the button. When only one save exists, one line under the prices says Latest line, Last line before tip once the game has started, or Saved line when it is not known to be a current price. On a narrow card, under the prices, the Win predictor and Health sit side by side once the card's footer is 672px wide, one over the other on a phone. The Win predictor is a ring between the two clubs that reads the moneyline with the vig taken out and speaks for the favourite. Health gives each club's days off, a battery and its last eight days from the saved schedule (`shared/win/WinPredictorPair.tsx` and `shared/health/RestPair.tsx`, which the gallery's Win predictor and Health tabs also draw). The preview above the card quotes that rest. Last five sits in the same card under both: each club's five finished games before this matchup, with the opponent, the score, and whether they covered. Its title sits above the card, and Spread, Moneyline and Total label the price columns. Each price sits in its own darker well, so the six boxes read apart from the card.

- A Studio price is the line over the odds (`o224.5` over `-110`, or just the moneyline), centered in one tile (`SlateOddsCell` with `plain`). It does not show the book or a Best tag. A college spread, moneyline, total or posted prop goes on the slip the same way, through `boardLeg` and `propLeg`. A game with no saved line adds nothing.
- A prop reads the same everywhere (`lib/research/propWording.ts`): "Over 24.5 PTS", "2+ 1Q REB" for a milestone, "Double-double" for a yes or no. PrizePicks and Underdog post no price, so their sides read More and Less and go on the slip without one.
- A price saves to the slip. Clicking anywhere else on the card opens the matchup, and so does the **Research matchup** pill on the card's top line: words in the action colour with no fill at rest, so it never looks like a price.

Studio shows a sportsbook in one place: the tile before each line in the Players column. Its other prices show none (`books: false` in `STUDIO_PRICE_LOOK`, `plain` in its slate looks). The shared price parts (`PropSides`, `SlateOddsCell`) can still draw a book's tile (`components/media/BookBadge.tsx`, with the books from `getSportsbooks`) for a look that asks for it, and `PriceButton` draws a green **Best** tag on a price the data marks best. The UI never decides which price is best.

### Checking a page

`scripts/page-check.js` loads Studio's pages and the map in hidden frames at 360, 390, 430, 768, 1024 and 1280px and lists what would look broken: a page wider than the screen, something off screen without a sideways row to reach it, text clipped or cut by an ellipsis or a line clamp, text that overlaps, an area that scrolls up and down inside another one, more than one area scrolling up and down below 1024px (from there the page, the docked panel and Players' roster column may scroll side by side), a sideways row with more to show but no fade, and a control whose centre, once scrolled into view, is covered so a tap would miss it. The phone tests run it at phone widths (see "Tests"); run it by hand for the wider ones.

1. Serve a production build (`npm run build && npx next start -p 3220`) and open any Studio page on it in a desktop-width browser tab. The dev server works too, but its frames load several times slower.
2. To check the slip with a long list, add eight or more picks first.
3. Paste the file into the console (or evaluate it), then run `await pageCheck()`. It lists the issues by width and page; nothing listed means the page is clean. Each page is audited once it has painted and then stopped changing, so a row's fade is in place before it is judged. Keep the tab in front while it runs: a browser slows a tab it is not showing.

`pageCheck.SETS` holds the cases, and `await pageCheck({ cases: pageCheck.SETS.pages })` runs one set:

- **pages**: Games, the matchup on each section, Players (with the game log and with an overlay), Leaders with each sample, Team, the map and its phone map view, and the two not-found pages, at every width.
- **docked**: Games, Matchup, Players, Leaders and Team with Stand Outs, then the slip, docked at 1280px.
- **sheets**: the Stand Outs and slip sheets on those pages below 1280px, Change player below 1024px, and All markets at every width.
- **menus**: a `Term` popover on Matchup, Players and Leaders at 390 and 1280px.

A page counts as loaded once its `<main>` has hydrated and no loading skeleton is left on it.

**Phone mode.** `{ phone: true }` (on `pageCheck` or `pageCheck.here`) adds the phone rules from `docs/PHONE.md`: a control that answers less than a 44px square around its centre (`small tap`), bars that stay put taking more than a quarter of the screen while it scrolls (`chrome`, measured once the page has settled after the scroll, so a header that folds is measured folded), and a field under 16px, which iOS zooms in on (`zooms on focus`). It also tries the taps in the top bar and every navigation. It is off by default; the phone tests turn it on. `pageCheck.here.open(entry)` and `pageCheck.here.audit()` (both return promises) are `here` in two steps, for a tool that looks at the page in between.

A case is a path, or an object with `path` and any of `widths`, `panel` (`"standOuts"` or `"slip"`, docked before the page loads), `open` (the label of the button that opens a sheet), `click` (a CSS selector, with `nth`), `sheet: true` for a sheet the URL opens itself, and `loading: true`. Pass `{ widths }` to narrow the widths. Cases with the same panel run four at a time, since the panel choice is saved for the whole browser. Progress and the last report are on `pageCheck.state`.

**Loading states.** Production pages are prerendered, so their skeletons never show there. Check them on the dev server with the network throttled (DevTools, or `Network.emulateNetworkConditions`) and `{ loading: true }`: the check waits for the styled skeleton, then audits it.

A case whose frame does not finish loading is retried once and then reported as "setup: …", which is the browser, not the page. A tab in the background draws only a couple of frames a second, and hidden frames then stall before they hydrate, so keep the tab on screen. When a busy browser leaves several pages unloaded, pass `{ parallel: 1 }`, or set the tab to the width you want (device emulation in DevTools), open the page and run `await pageCheck.here()`, or `pageCheck.here({ open: "Stand Outs" })` for a sheet.

**Bundle sizes.** `node scripts/bundle-sizes.mjs --chunks`, run in this folder after `npm run build`, prints each page's JavaScript, CSS, fonts and HTML, and which chunks carry which source files.

## Studio

### Studio's frame and panel

Studio has its own frame (`features/studio/shell/StudioShell.tsx`), rendered once by `(studio)/layout.tsx` so it stays put between pages. Moving between Games, Players, Leaders, a matchup and a team keeps the current page on screen until the next one is ready. Games and Players are the main items in the rail (the tab bar on phones), Leaders is a smaller one below them, and Matchup and a team count as Games because each is reached from a game. Each page starts with one header (`StudioPageHeader.tsx`), above its scroll area so it stays put: a 44px row with the date, then the game, then the player, each a menu where there is a choice. The date menu groups the nights into preseason, the regular season, the play-in and the playoffs. Two rows choose a phase and then a month, and the list shows only that month's nights, in a frame that stays the same size on a wide screen. The list opens on the current slate month, with **Tonight** as the third night when today has games, and with the next night that has games as the third night when today has none. On a phone that sheet fills the screen. A team search narrows those nights to the clubs you pick, and each night shows those clubs as overlapping logos. An All button lists every club, best record first, without showing the record. A phase or a month leaves that list and shows that month's nights. Hovering a night shows that night's games beside the menu, growing down the screen when the night is long, and scrolling the rest behind a fade. On a page with sections a row of section tabs sits under the header. Matchup puts that night's games between the crumbs and those tabs. When the night on screen is not the current one, a button at the right of the header returns there in one click. It says **Tonight** when today has games, and the weekday of the next game day when today has none. The date beside the game is that game's own night, so a final never reads as tonight. The crumb row opens on the date so it stays in view. On a phone the crumbs scroll sideways on their own, opening on the last one, and the **Stand Outs** button stays pinned beside them; the game's tip time is left to the page below 640px. Players hides its player crumb below 1024px, where the picker row names the player. Every control in the header answers a 44px tap while drawing at its usual size: `tap-target` in `globals.css` grows the area a tap reaches with a pseudo-element, and the top bar's pills use it too. A page with tabs passes its scroll area as `scroller`: below 768px the crumb row then folds away on a scroll down and slides back on a scroll up (`hooks/useCollapsingHeader.ts`, with the rule in the pure `lib/headerCollapse.ts`), so only the tabs and the bars stay on screen. A row the page passes as `underRow` folds with those crumbs. Folded, the row is inert and hidden. A page that keeps its own desktop row passes it as `wideRow`, which replaces the crumb row from 640px. The rail remembers the game and the player in front, so Players opens on the player last researched for that night.

On a phone Studio behaves like an app. Every control has a pressed fill (`active:`, the same fill as its hover) that shows the moment a finger lands; Studio turns off the browser's grey tap flash and the double-tap zoom (`globals.css`), and `hooks/usePressFeedback.ts` adds the touch listener iOS needs before it shows `:active`. A tab change keeps the page on screen until the next one is ready, but a tapped tab is lit at once and, if the page takes more than 150ms, a thin line runs along the bottom of the top bar (`StudioPending.tsx`, fed by `hooks/useNavigationPending.ts`, which watches link taps; `lib/navPending.ts` decides which taps open another page). A Players player or date change shows the named person, or a loading board, while that night loads. A new page fades in over 150ms (`hooks/usePageArrival.ts`), and sheets slide back down when the × or Escape closes them. Each page's scroll area is marked `data-page-scroller` and remembers its position for the tab's session (`hooks/useScrollMemory.ts`, `lib/scrollMemory.ts`): Back or Forward returns to it, a page already visited keeps it, and tapping the tab already open scrolls back to the top. Search fields ask for a Search key with no autocorrect or capitals, and Enter puts the keyboard away (`components/ui/searchInput.ts`); the slip's stake asks for a Done key and is 16px on a phone. While a field has focus the tab bar steps aside, and `interactive-widget=resizes-content` makes Android's keyboard shrink the page rather than cover it. The browser bar takes the top bar's colour, Harbor's too (`StudioTheme`). PickPilot installs to the home screen (`app/manifest.ts`, icons from `lib/appIcon.tsx`): it opens on Games, full screen, with the status bar over the top bar, which pads itself (`pt-safe`). All motion stops when the system asks for reduced motion.

On a phone (below 640px) the top bar is one 56px row that fits at 360px: the PickPilot mark, then the search button, then **Original** | **Harbor** and **Studio** | **Broadcast**, in smaller type with a 44px tap area each. The mark is a placeholder (`PlaceholderMark` in `components/preview/PreviewChrome.tsx`, the favicon's tile and arrow) until there is an official logo. It opens a menu (`StudioLeagueMenu.tsx`, on `ChoiceMenu`): the sports row across the top, then **Games**, then every league from `getLeagues`, the current one checked. Choosing another league keeps the Studio page and the color, and drops the game, player and date (`switchLeagueHref` in `lib/routes.ts`), so adding a league to the data is enough for it to appear and work there. NBA and CBB on that row open that league and keep the Studio page. The other sports are on that row and do not open a page. From 640px the wordmark is back, and that same row sits beside it (`StudioSports.tsx`): NFL, NBA, NHL, CBB, Soccer, CFB, MLB and WNBA. Each picture is that league's own logo (`public/sports`, through `sportLogoUrl`), except Soccer, which is a ball because soccer is many leagues and has no one mark. The league on screen is the filled chip. The row scrolls sideways once the bar runs out of room. It stays out of the phone's top bar, which is already full, and a second row there would take more than a quarter of the screen. The pills are their usual size from 640px. The phone tab bar is on every Studio page, the map included. Its tabs are 56px tall and the bar grows under them by the home indicator's room (`pb-safe`), so nothing sits in it.

The frame fills the window and never scrolls: each page scrolls inside its own areas. The Studio scope is `relative h-dvh overflow-clip`, so absolutely placed screen-reader labels stay inside it, and `clip` (unlike `hidden`) cannot be scrolled by focus or `scrollIntoView`. `globals.css` also turns off the window's overscroll while Studio is on screen (`html:has(.theme-studio)`), so the page never bounces past its frame or pulls to refresh.

The side panel is the one described under Page layout, docked as a card with a 12px margin on every side (`features/studio/shell/StudioPanel.tsx`). Above that card, with a 16px gap, is the search (`StudioFinder.tsx`): players and teams, matched as you type, from the saved names. It uses the same matcher as the Players search, so typos, nicknames and club slang work here too. An empty field lists the last few opened from here, and under them ten players on that night, the biggest last-five moves first (`lib/search/trending.ts`). With nothing opened yet, that night's list is the whole menu. College search lists clubs from the slate and player names from the saved boxes; an empty college field has no trending list. A row opens that player's chart, or the club's page, on the slate night. The next or last game on that page opens the matchup. Below 1280px the box is a sheet opened from the top bar, because the card is not docked. A bar across the top of the card, the same width as the card, switches Stand Outs and the slip, and the card is always one of them. On NBA Players the card rests on Top performers. On college Players it rests on Stand Outs. On Matchup it opens on Stand Outs, and that game's conference standings stay one tap away, with the same bar switching among the three. The slip itself is `StudioSlip.tsx`. A pick shows the bet, the matchup, the hit rate when the page had one (green from 80%, amber from 60%, red below), and the price. It does not show a book.

The widths at 1280px: the rail is 64px, so the page is 1216px with the panel closed and 872px with it open. Check a Studio change at 1280px with the panel open, where the page is narrowest.

### The map

**Broadcast** in the header opens `/nba/studio/map`, or `/cbb/studio/map` on college. The top bar stays the one Studio uses, so switching to the map does not move it. The flight map (`components/research/map/BroadcastMap.tsx`) fills the window under the header, with no Stand Outs card and no docked slip, and a wider list of the night's games on its left (`StudioMapList.tsx`). The list scrolls on its own. Each row is a short stack: the tip and network, then each team's full name and record with its spread, moneyline and total on one line under the name, and **Research matchup**, which opens that game without choosing it first. Clicking the row still chooses the game, and so does a city or a flight. The chosen game's card stays at the bottom center of the map, short and narrow so the drawing stays visible. The tip and network sit at the top left, and each team's name lines up with its spread, moneyline and total. The chosen row in the list is filled and marked. The page itself does not scroll. The drawing uses Studio's type and the Original or Harbor field. Land is one step lighter than that field. City letters step aside for a logo, a shared state splits between the two clubs, and clicking a logo or its part of the state chooses that game. The other flights are white. The chosen flight is the one green line, and it is moving. Choosing Broadcast again opens the map, still on that night and that game. Below 768px the list and the map take turns. The page opens on the list, which fills the space between the header and the tab bar and is the one thing that scrolls; each price there is 44px tall. **List | Map** sits above it (`?view=map`, kept with `replace`). Choosing a row stays on the list, and coming back from the map scrolls the chosen row into view. The map view draws the whole map with the chosen game's card under it rather than over it (`StudioMapSheet.tsx`): the tip and network, both teams with full names that wrap and their records, the trip that wraps too, and **Research matchup**, without the prices, which are in the list. Its × (`components/ui/CloseButton.tsx`, the same × the bottom sheet uses) leaves no game chosen: no lit flight, no card and no filled row, so the map has the room. Choosing a flight or a city, the same one included, brings the card back. One tap chooses: on the map only a mouse lights what it passes over, and focus lights a flight only from the keyboard, because a tap on a phone fires both and Safari takes a page that changes under the finger as the whole tap (`components/research/map/byMouse.ts`). Each flight's tap band is 18px wide on screen at any size. The map zooms (`zoomable` on `BroadcastMap`, `useMapZoom.ts`, the maths in `lib/map/zoom.ts`): a pinch or a drag on a phone, the wheel, a trackpad's pinch or a drag with the mouse, and the **+** and **−** buttons (`MapZoomControls.tsx`, under the drawing on a phone and over the ocean at the top left from 768px), with a third that shows the whole map again once zoomed. The states, flights, cities and their labels grow together, up to six times; a drag never chooses a game, and the drawing always covers the screen once it is larger than it. On a phone the map keeps Studio's tab bar, and its **Slip** opens the slip as a sheet (`StudioPanel` with `sheetOnly`: never docked, no switch to Stand Outs, which the map has none of, and no column kept for the card, `dockable={false}` on `CollapsiblePanel`). From 768px the map has neither the rail nor the tab bar.

College uses that same list and map. Clubs sit at campus coordinates keyed by ESPN team id (`lib/cbbPlaces.ts`), never at an NBA arena. A home game arrives at the home campus. A saved neutral game arrives at the saved venue city, so Miami at Florida on 2 Nov 2026 arrives in Tampa. A non-neutral game with no saved venue still uses the home campus. A neutral game with no saved venue, a club or city with no coordinates, or a point the US projection drops, stays on the list and draws no flight. Only clubs playing that night are drawn. Only the chosen game paints its two states. Unchosen college abbreviation labels stay off, so they cannot cover one another. The chosen game's card shows miles and the time zone from those campus and venue points. The website never geocodes while someone is browsing.

### Studio Matchup

The Matchup page follows the game with parent tabs. A scheduled game shows **Pre-game**: **Odds**, **Court**, **Lineups**, **Players**, **Scoring share**, **Bench** and **Injuries**, each section its own card. A live NBA game shows **Pre-game** and **Live**, sharing the sticky row; Live holds the Game card. When a scheduled game tips, the open page switches to Live. A final shows **Post-game** and the saved tape, and the Pre-game research stays off. College Matchup uses that same frame, with **Odds**, **Top 25**, **Venue splits**, **Lineups**, **Scoring share** and **Bench** on Pre-game, and **Game** on Post-game when the opened game is a final. An unfinished college game stays on Pre-game. Court, Players and Injuries stay off the college page. College **Lineups** draws both clubs' fives on a wide card, away left and home right, paired by saved G / F / C in order. A leftover starter stays on his side with his letter in the middle and a blank opposite. A narrow card shows one five and the club switch (`?five=other`). Each starter shows points, rebounds and assists for the chosen sample (`?window`: H2H, L5, L10, L20 and the season), from the games before that club's latest final. A missed game stays out. A sample with no games stays blank, never 0. Faces stay initials. The comparison follows the same `?window` sample: Points, Allowed, Margin, Rebounds, Assists and Threes from that club's games before the final that named the five. Each non-blank figure carries a national rank from the D-I save, on that same sample and cutoff, as `8th (90.2)`. Rank 1 is best. H2H has no rank. A blank row has no rank. The caption names the sample. Under three games reads Not enough games, and no games reads Not saved, never 0. H2H with no meetings stays blank. A ranked club shows its AP rank before the name, and a saved neutral site says Neutral. Odds shows the saved college prices, with the open under each price when both saves share a book, or "No line was saved before tip." The preview is written from the figures on the page and quotes a win chance only when both moneyline prices exist. In the header, at the very top above the date and matchup row, the night strip puts the opened game in the middle (`matchup/MatchupNightBar.tsx`): the away score, then the home score. The scores use `text-score`. A missing score stays blank. A live game puts the latest play's clock between the two scores. The club with the ball has its score filled in that club's colour, with the same space around the number on every side. The other score stays white. A final shows **Final** the same way, with no possession mark. A scheduled game shows the tip. The clubs stay on the date and matchup row. From 640px, up to five games sit on the left and every other game on that night scrolls on the right. The left five are the games starred on this league and night, saved in the browser; until any game is starred, they fill with live games, then the opened game, then the rest of the night. A star is league, date and game, and a night holds at most five. The star sits at the far right of the date and matchup row, and only the opened game can be starred or unstarred. A starred game on the strip carries a small star. Opening a game and starring it are separate taps. Each logo sits in the page's framed tile. The current game is filled. A live game shows the score with a live dot. A final shows the score. Each pair opens that game and keeps the section and the samples, the same way the header's game menu does. Below 640px the headline score stays, with previous and next game, and one sideways row lists the night with starred games first. Below 768px the strip folds with the crumbs on a scroll down, so the tabs stay. Stand Outs opens with the overview: a short paragraph with the favourite's win chance (or the records when no line was saved), then the records and conference places, each club's last five and its record against the spread, each club's rest, and each club's heaviest absence on the shown injury report, named with his status. The findings sit under that paragraph, and the card is sized so Stand Outs does not scroll. Odds holds the prices, the open under each price when both saves share a book, the Win predictor ring, then each club's rest, each club's conference rank, record, home, and road from finals before this matchup, and each club's recent form. That form starts folded, so the prices stay on the first screen. A filled **Recent form** row shows the win-loss record and the rest, and a chevron marks that it opens. Opened, **Last 8 Days** lists those eight calendar days newest first: a played day is the date, the result, the opponent's logo and name, and the score; a day off is the date and a gray bar. **Last 5 Games** lists only the last five finished games, with the win or loss and no empty days in between. From a 48rem Odds card the chapter is two columns, away on the left and home on the right: each club named once, with a larger logo and the win chance beside the name, then that club's spread, moneyline, and total in a row, then that folded form across the full width of that club's side, with that club's colour fading down the column. The win ring sits at the top between the teams, vertically centered with them, with no tile behind it and no figure in the middle. The win chances beside the names are enough. When the two clubs' colours are too alike, the home club's ring is grey and the away club keeps its colour; logos, names and the wash behind each column stay in the club's own colour. A narrower card keeps the stacked blocks. The conference standings sit in the side card, behind Stand Outs. A row opens that club's soonest unfinished game, including one that is live. When every saved game is finished, it opens the last one. The blocks on Odds are a step lighter again. Every title sits above its box, in the same face and size. Each section says so in words when its data is missing, instead of showing zeros. **Lineups**, **Players** and **Scoring share** each have their own switch under the title: **H2H**, **L5**, **L10**, **L20**, the season on screen and **'25-'26**. Lineups is `?window`, Players is `?players`, Scoring share is `?share`, and the season sample is left out of each. Changing one leaves the others as they are. Stand Outs follow Lineups. On Lineups and Players, L5, L10 and L20 are his last 5, 10 and 20 games this season. H2H is his games against tonight's opponent in both saved seasons. '25-'26 is every game he played in 2025-26. A player with no games in that sample reads "No games". Scoring share uses the club's games in that sample, not each player's own last N. **Court** is the drawing on its own, the full width of the section: the lines and the ten starters, with no ground behind it. Each half, and the ring around each starter, glows in that team's colour. A starter on the court opens his duel. The card sits over the other starters, so their names and headshots stay behind it. **Research player** opens that starter on this matchup's night. **Lineups** follows: the five starters, each with his name, position, and points, rebounds and assists, with Team comparison beside them from a 48rem section. The bench is in Players. A projected lineup is labelled Expected starters and says it is not locked in. A confirmed lineup adds no words. Team comparison has its own switch (`?team`): **L3**, **L5**, **L10**, **L20**, the season on screen and **'25-'26**. L3 to L20 are the club's latest 3, 5, 10 and 20 saved games this season, ranked only among the clubs that have that many. '25-'26 is last season's line and its league ranks. A sample either club does not have says so in place of the radar and Lines ("Not enough games for L20: NYK has fewer than 20 this season."), never with season figures standing in. Its **Radar** view is the radar with both clubs' offense ranks under it. **Lines** (`?compare=lines`) puts one club's offense against the other club's defense, stat by stat: each side's average and league rank, and a bar from the middle toward the better rank, in that club's colour, under the words **Offensive advantage** and **Defensive advantage**. The same grey rule as the Odds ring applies: when the two colours are too alike, the home club's radar, ranks and bars are grey. A line under the rows says which side has more of the edges. Pace belongs to neither side, so Lines leaves it out, and a stat missing on either side is left out rather than shown as zero. **Swap** (`?attack=home`) puts the home offense first. Every sample and both views are drawn, so the switches work before the page's scripts attach. **Players** lists the rotation by points, each player in his own box, three at a time: **Show more** adds the next three and **Show less** returns to the first three. **Scoring share** is next. Each team has a multicolour donut with a table beside it from the card's 28rem, side by side from a 48rem section. The split is the club's saved boxes before this game: every player who logged minutes for that club in the chosen sample. L5, L10 and L20 are the club's last 5, 10 and 20 games. A game he missed stays out. A player with no minutes in the sample stays out of the split, and a missed game does not become a 0% share. A player's slice is his share of that club's total in the sample, the sum of the boxes he played. Everyone past the five biggest shares is one grey slice, "The rest". The table gives each total and percent. **Points**, **Rebounds**, **Assists** and **3PM** sit at the right of the title (`?dist`, points left out). A missing five does not blank the card. A club with no played games in the sample says "{abbr} has no games in this sample." Last season fills only the last-season switch, never this season, L5, L10 or L20. H2H with no meetings stays blank. One with none of that stat says "has no rebounds in this sample". A box that did not record threes stays missing, never 0. When no box in the sample recorded a three, the card says "Threes were not in the saved box scores." The Matchup night file carries that split beside bench depth. **Bench** follows, both clubs side by side from a 48rem section. Each club has a ring for the starters' share of its minutes, its bench points per game, and two split bars of starters against bench, minutes and points per game. Its switch (`?bench`) is **L10** and the season on screen, the season left out. Both come from the club's games before this one: who started is the game's actual lineup, and a game counts once its five starters all played. A club with no such games says "has no games in this sample". **Injuries** follows, with both teams side by side from a 36rem section. Each team says how many players are injured, or that none are. Each row is the player, the short reason from the report and his status, then his minutes and points per game from the same season (this season when he has played it, otherwise last season, which the row names). Under that, how his club's leading scorer has done without him this season: "Miller 15.6 to 21.0 points, 13 games without", his points per game with him, then without him. A game the injured player is missing from the box score counts as one he missed. The line appears only when both sides have at least three games (`MIN_WITHOUT_GAMES` in `lib/research/teammateWithout.ts`), so a player out all season has none. The date, the game and the rest of the write-up stay off the row, and a stand-out uses that same short reason. **Game** is the Live card on a live NBA game and the Post-game card on a final: the saved tape, with the scoring summary, latest plays, team stats, box score, lead chart, and a shot chart when spots were saved. A live game is labelled As of the last saved play, with a **Live** mark. The night strip holds the clock. The club with the ball has its headline score filled in that club's colour, with the same space around the number on every side; the other score stays white. The Game card scores stay white with no fill. The clock is the last saved play's clock, and it stays on that play until the next play arrives, then it jumps. It does not count seconds down on its own. Possession follows that same latest play. The live score is the later of the tape and the scoreboard. When the scoreboard is ahead of the tape, a basket of 2 or 3 gives the ball to the other club, and a single point keeps the scoring club at the line unless that point finished the trip, so the highlight stays with the score on screen. On a live game the tape, the clock, possession and the play list stay on the latest play. Tapping a shot, a play, a period or the lead chart only highlights that play, and the play list stays on the newest plays. The Previous score, Next score and Jump to latest controls stay off while the game is live. While that game is scheduled or on, the open page asks `/api/nba/live/matchup` twice a second, and that ask looks for a newer save instead of waiting out the short hold other pages use, then moves the Game card, the header score and the night strip in place. Tip opens Live. A failed look leaves the last tape on screen. A final is labelled Replay of the saved tape. The playhead, shot club, shot result and box club stay in the URL (`?play`, `?shots`, `?result`, `?box`). On a final, scrubbing the tape shows that play's clock. Missing plays say "This game's plays were not saved." Missing spots say "The spots were not saved." A scheduled game leaves Game off.

- From 640px the context row (`StudioMatchupTop.tsx`, the header's `wideRow`) names the night, then the tip, the early or late window while the game is still scheduled, and the network beside it. The jump to today, or to the next game day, sits at the right of that row, away from the tip, and the star for the opened game sits at the far right. The two teams are centered on the row, whatever sits to either side. The small scores stay off that pair: the night strip holds the headline score. Below 640px the header's crumb row takes its place: the date, then the jump to today as the word itself (Tonight, or the next game day) with no filled pill, then the game as a two-line menu (the matchup over the tip and network). **Stand Outs** stays at the right of the row, with the star after it; the records are in the Odds card. The sample lives on Lineups, Players and Scoring share, not in this row. The night's games sit above that row, then the parent tabs (`StudioMatchupBar.tsx`) sit in the header above the scroll area, so nothing scrolls under them, and span the width: Pre-game, and Live or Post-game when the game has reached that point. One tab fills the row. Two share it equally. Each is 44px tall. On Pre-game the section shortcuts sit as the first row inside the scroll area: Odds, Court, Lineups, Players, Scoring share, Bench and Injuries. The underline follows the section in view, and the row scrolls sideways to keep that tab clear of its fades. Live and Post-game have no second shortcut row. On a phone the crumbs and the games fold while reading down and come back on a scroll up. The spread, moneyline and total stay in the Odds card and scroll away with it. The card has no venue line.
- The Pre-game shortcuts (`components/ui/SectionNav.tsx`) are links to `#matchup-<section>`. A click scrolls the section to the top of the scroll area and moves focus to its title; a middle or modified click works as a normal link. While the page scrolls, the shortcut for the section in view is underlined and the URL's `section` follows it (`hooks/useSectionSpy.ts`, with the pure choice in `lib/activeSection.ts`). Choosing Live or Post-game writes `section=game`. Choosing Pre-game while the game is live writes the last Pre-game section, Odds if none was read.
- **Coming back keeps your choices.** Each section's games, Team comparison's window, view and offense, the stat, rotation and section live in the URL, so Back restores them, and with Activity the scroll position too. The last view is also remembered per game (`lastMatchup` in `recentStore`), so a **Research matchup** link to the same game, from the player hero, a game card or a crumb, opens on the same choices (`shared/useMatchupHref.ts`). The remembered view is added only after hydration, so the server and the first paint agree.

### Studio Players

Clicking Players opens tonight's board (`features/studio/players/board/`) beside the column of that night's games: one row per posted prop with the player, his bars, line, hit rate and defense rank. Below 1280px a headshot strip of the best hit rates sits above the rows. It follows the ticked stats and the sample, shows each player once and hides during a search. From 1280px the side card shows the best last-10 hit rates in the league, from each team's latest final: the top three as cutouts, the best in the middle and larger, those three listed under the faces, then the next best under that. The stat menu and the search do not change that list. Stand Outs or the slip covers that list. A row opens that player on that stat and sample. Back and **All players** return to the same filters, search and scroll position.

One bar sits above the rows. The games menu ticks any number of games. The stats menu scrolls through the groups Main, Combos, Defense, Fantasy and Periods, with **Only** on each row and **Select all**, **Reset** and **Done** under them. Points is the default and one stat always stays ticked. Both menus apply at once and stay open. The sample menu offers L5, L10, L15, L20 and Season. The hit rate counts the whole sample and the bars draw its newest 20 games. Rows from an older publisher carry no season log, so they offer L5 and L10. A count and **Reset** end the bar. The board opens with the biggest line first. Clicking Player, Line, Hit rate or DEF sorts, reverses and then returns to that order, with missing values last. A sort menu does the same on a narrow board, and everywhere once some row has a grade, and it also offers lineup order. Players with no prop for the ticked stats fold under "+N players without lines", unless nobody has one. Rows load 60 at a time on scroll. From 640px the bar and headings stick to the top. Stand Outs follow the ticked games, stats and sample, point at the exact row and pass over players ruled out.

The board's search uses the same engine as the column's, described below, and filters the table as you type (`lib/search/boardSearch.ts`). It covers every game on the night. Naming a player shows all his props, while a team or group keeps the ticked stats. A typed stat or sample overrides the menus while it is in the query. The best matches come first and a chosen sort orders within each level of match. A strip above the rows offers matching games, which filter the board, and players and games on other nights. The arrow keys walk the strip and then the rows. The empty field offers recent picks and example queries.

From a 48rem page (`@3xl`, the page's own width) a column sits on the left of the board and of the chart (`features/studio/players/column/`), 18rem wide and 20rem from a 64rem page. A stat menu, a games menu and a search field stay fixed at its top, over one scrolling list of the night's games, earliest tip first. Each tile is the away club, then the weekday over the tip, Live or Final over the score, or Postponed, then the home club. A missing score is left out, and a game with no players is dimmed and says "No players yet".

Choosing a game expands its players under that tile, one game at a time, and choosing it again collapses it. The open tile becomes a one-line header ("CHI @ ATL · Tue 7:00 PM", "Final 101–99", or Live and the score) and sticks to the top while its players scroll. Above the rows of an upcoming game with lines, `DataAge` says how old the prices are. The players are grouped by club, away first, and within a club the biggest line for the chosen stat comes first. Each row has the headshot, then the name, position and grade over the sportsbook's tile, the line and both prices ("FD", "24.5 PTS", "O -110 U -110"). Hovering the tile names the book. The line and both prices come from that one book, the same prop the chart, the board and Leaders use. Over is tinted green and Under red, here and on the chart (`sideTone.ts`). In the column they are only to read: the whole row opens the player, and picks are added from the chart. A missing or zero price reads "N/A" in grey. A yes or no and a milestone show one "Yes" price, and a pick'em site More and Less alone. Rows from an older publisher carry no under price, so the server fills it and the book from the rosters and each player's file (`studioFiles/olderNightPrices.ts`). A row still without them shows the over alone and no tile. In the column the prices take smaller type, and in the narrower one the tile, line and prices sit under the headshot too. The prices move under the line when both do not fit. Players with no line for the stat show their last-10 average, or how often a yes or no hit, in muted text (`unlinedForm.ts`), and fold under "+N players without lines", unless nobody on that club has one. Opening a player from anywhere expands his game and scrolls his row into view. Expanding another game beside him keeps his chart until another player is chosen. The column stays mounted from one player to the next, and each side scrolls on its own.

The games menu narrows the list to one game, and **All games** brings the others back around it. The grouped stat menu changes the line and prices on every row of the column and hides nobody. It stays in step with the chart's tabs, including the market a chart starts on when the address names no stat, and carries over to the next player. It offers only the stats the loaded rows carry, so a board from an older publisher shows eight or five. Back undoes a choice.

Below a 48rem page **Choose a player** on the board, or **Change player** beside a chart, opens the same column in a sheet. In the sheet the two menus open in place of the list, expanding a game stays in the sheet, and choosing a player closes it.

Typing in the column's search replaces the list with results, worked out in the browser (`lib/search/slateSearch.ts`). It reads names in any order or partly typed, typos and sound-alikes, nicknames ("sga", "wemby"), club slang, matchups ("bos chi", "tatum vs bulls"), a stat ("jokic reb"), a sample ("tatum l5", "celtics last 20", "season"), a group ("celtics guards", "live", "hot") and a day ("lakers tomorrow", "celtics dec 10"). Days count from the night in view. Exact and prefix matches beat typos, and a player's own name beats a match through his club. Ties go to tonight's players, the open game, recent picks and then minutes. Results are grouped as Top result, Games, Players and Other nights. A player on this night shows the same line and prices as his row, with his hit rate. Understood parts show as chips that can be removed. A word that matches nothing is dropped with a note, and a query with no match offers the closest names. Every player and game on the night is there at once. The rest of the season arrives with the search file, loaded while the page is idle or when the field is focused: any player listed on a Players night this season opens on his next game with a roster, or else his latest. `/` or Cmd/Ctrl+K focuses the column field when it is on screen, and the board field on a narrower page. The arrow keys and Enter pick, and Escape clears and then leaves. On a phone Enter puts the keyboard away. Focusing the empty field shows recent picks above the games.

Opening a player from the results keeps the search, on another night too (`useColumnSearch.ts`, `lib/search/keptSearch.ts`). His result is filled, the list holds its order and scroll position, and the arrow keys step through its players. A typed stat sets the menu while it is in the query. Picking a player, or choosing from the menu or the chart's tabs, takes that word out. A day such as "tomorrow" becomes a date before the search moves to another night. **Show N more** adds 20 results under a capped list. Picking a game and using the games menu clear the search.

A bandage marks each player on the injury report: yellow for Questionable or Doubtful, and red for Out, whatever the reason (`lib/research/injuryMark.ts`, `components/research/InjuryMark.tsx`). Probable and Day-To-Day have none. The mark sits at the right end of the name in the column, in search results for that night and on the board, in the corner of a top performer's card, and beside the position under his name, where the status is written out. Hover, keyboard focus or a tap opens a bubble with the status and the short reason, or the status alone when the report gives none or its write-up names no injury (`shortInjuryReason`). Leaving, a second tap, a tap elsewhere or Escape closes it, and Escape closes only the bubble. Reaching a result with the arrow keys opens its bubble too, and the first Escape closes that before it clears the search. The mark lies beside the row's link over room the link leaves free, so tapping it never opens the player. A screen reader hears the status and reason with the row. A closed "+N players without lines" counts the marked players inside it, one count for each colour.

Only a game that has not started shows marks. An official report line names its game's date, as in `(2026-12-30, NOP@DET)`, and marks that date alone. An entry with no date marks the club's upcoming games. Players are matched by id. Once a game has a lineup or props, a marked player missing from both is added to the end of his club's bench (`data/fixtures/nba/realRoster.ts`). A scheduled game then lists every other player on that club's saved active roster (`real-rosters.json`). A live or final lists every player whose last appearance on or before that date was for that club, plus anyone with a box in that game, and does not use today's roster. A missing roster file lists nobody extra. His chart and search put him on the club the report or the roster names. Search on other nights finds him too, and a player known only from the report is in search only while some night lists him (`searchPlayers.ts`). Matchup keeps its own rosters. A player with no posted line still opens the chart, on a custom line near his last-10 average. The browser works the marks out from the injury reports in the night's file (`readNightRows`), so files from an older publisher show them on listed players. Added players arrive when the updater rebuilds.

Players without a line come in three tiers, in the column and on the board: those who may still play, then those ruled out, then those whose official line starts with "G League" (`isGLeague`). A two-way player listed with an injury sits with the injured. Inside the last two tiers the most minutes come first, and a sort chosen on the board works inside each tier. Search keeps its own order. A player ruled out who still has a line stays among the lines, with the red mark.

Top performers, "hot" searches and the board's Stand Outs leave out players ruled out, and a game that opens on its first player passes over them. A player's own absence is never named as a teammate out. The teammate filter lists the club's rotation, including a teammate out tonight, and leaves out those in the G League (`filterTeammates`). Each teammate is Any, With or Without.

A player with no games this season who played in 2025-26 opens on 25/26, on the chart and in the game log, unless the address names a sample (`openingWindow` in `logFilters.ts`). If 2025-26 is empty too, he opens on 24/25 when that log exists.

Under the header, the player's name row carries his next game (`PlayerGameBar.tsx`, on the same row as the headshot in `PropPlayerHeader.tsx`). It is the same closed matchup as the Matchup header (`StudioMatchupPair.tsx`): each side is the logo, the abbreviation and the record, with the score once the game has one. **Next Game:** sits on its left, with the tip and the window on the line under that label. A game already started or finished is labeled Live, Final or Postponed instead. That matchup is the game menu. It and the breadcrumb always name the open player's own game, and choosing another game there opens that game's first player. Shot zones draws the player lined up across from him on the same court, with the difference in the card on the right. **Swap** puts that player in front. When the lineup names no one across from him, that card is where he shoots and how tonight's defense ranks those zones. When that lineup is still expected, the card is titled Expected matchup and says it is not locked in.

The research column is, in order: who he is (name in the headline face, position, and his next game on that same row), then the shared prop panel in Studio's price look (tabs for Points, Rebounds, Assists and Threes with a grouped **More** menu, the line and grade, Over and Under with no book mark, the sample, **All markets**, **Add to chart**, and the game bars). The bars are 24px wide with rounded corners, set close together and centered when the sample is short, on a short plot so the court starts on the first screen. Filters stays on the right edge of the card, and Clear all sits to its left. The panel slides in from the right and squeezes the chart left, and slides back out the same way. The open panel stays the height of the chart and scrolls on its own, so each extra range does not stretch the card. Clear all and Filters stay above that scroll. Each range keeps its name and bounds on one row, a slider line under them, and Challenging and Favorable under the line. Add to chart sits on the left. Clear all puts the sample back to this season's last 10. Filters has four tabs, Suggested, Opp Rankings, Splits and Stats. Suggested is Minutes, Def vs Position, H2H, Opp Pace, Opp Def Rtg, USG%, FGA, Def vs Pull Up and Def vs Restricted Area. Suggested keeps the order in `SUGGESTED_IDS`. Opp Rankings has three headings: Team Defense (Position, DefRtg, Pull Up, Pace, 3PT Att Allowed, FT Att Allowed), Play Types (PnR Ball Handler, Isolation, Transition, Spot Up, Handoff, Post Up, Putback, Off Screen) and Shooting Zones (Above the Break, Mid Range, Paint non-RA, Restricted Area). Play Types rank points allowed per possession over the whole regular season, from NBA.com, so that heading says "Season rank" with the day it was read, an early game's rank includes later games, and L5, L10 and L15 leave it alone. `SHOW_PLAY_TYPES` in `playTypeRanks.ts` takes all eight off the site. Each ranking chip shows tonight's opponent rank, colored from tough to favorable. Opp Rankings, and a ranking slider opened from Suggested, can switch All, L5, L10 and L15. All is the season-to-date entering rank and stays out of the address. L5, L10 and L15 rank from that many earlier games, and a team needs the full window. Every range chip turns on open (`min:~` in the address) and removes nothing until a bound is set, so adding a season never drops a game. A stat handle at the end of its scale, and a ranking from #1 to #30, are open too, and an old `dvp:1~30` link reads that way. The active chip shows a range once one is set. A game with no figure for a set range is left out, and a line under the sliders says how many. A chip that is on keeps its place when the chosen seasons cannot answer it, and reads "No data in these seasons." A dual slider and two number fields set it. Challenging sets #1–10 and Favorable sets #21–30. Time of Possession steps by 0.1; the other ranges step by 1. A ranking filter keeps games whose entering rank for the chosen window sits inside the range. A night with no rank for that window stays out. Rank 1 is the toughest, the slowest pace, or the fewest attempts allowed. College lined players hide the ranking window, because their log has no opponent ranks. Splits are H2H, Home, Away, Regular Season, Playoffs, B2B, Blowout, No Blowout, Win/Loss Margin and Game Total Pts. H2H stays `opp:` tonight's opponent, so the chart shortcut still works. Home and Away replace each other, and so do Regular Season and Playoffs, and Blowout and No Blowout. A blowout is a final margin of 20 or more. B2B is the second night of a team back-to-back, counted from the team schedule. Stats are Minutes, Points, Assists, Rebounds, USG%, FG%, FGA, 3PA, 3P, FTA, Fouls, Drives and Time of Possession. FG% leaves out a game with no attempts. A game missing the needed value stays out. An empty sample says `No matching games.` Position rank still follows the charted stat (`statDefense.ts`). Any, With and Without on a teammate keep every game, the games he played, or the games he sat. A teammate played when he has a box row that night with minutes above 0. He sat when the team played and he did not: zero minutes, a blank minute, or no row on the sheet. Games before he joined that club or after he left sit on neither side. The chosen side shows how the charted average changes against the other side, and how many games that side covers. The change appears only when both sides have two games. Filters stack: a game must match every one, and the newest 10 or 20 are taken after that. Search filters sits above the tabs and reads whole phrases, such as `away vs top 10 defense 30+ min` or `b2b without white 25/26` (`lib/research/filterSearch/`). It knows nicknames, typos, clubs, teammates, seasons, game counts and figures. Top and tough are #1–10; bad, weak and soft are #21–30. Typing only offers: one row lists the filters it understood and the games left, and Enter or a tap applies them on top of what is on. It says when one filter replaces another, which words it did not understand, and which seasons have the data. A name that fits two teammates is asked about, never picked. Under that row, chips from every tab and teammates still match by part of a name. Filters opens on the right of that card (a sheet on a phone) and the bars and the sample rates use the same games. A night his team played without him stays on the chart, with the opponent and the date and the word Out, and no bar. That includes a boxed team game that left him off the sheet. It is not a zero and it is not in the sample. Numbers use the same text face as the rest of Studio. Under that, **Shot zones** and **Game log**. Shot zones is the half-court. The player lined up across from him is drawn on it too, and the difference sits in the card on the right. With no one across from him, that card is where he shoots and how tonight's defense ranks those zones. When the lineup is still expected, the card is titled Expected matchup and says it is not locked in. Under the court, two columns sit side by side. One says how similar players did on points against tonight's opponent. A row opens that player's page on the night he played. The other says how he has done on tonight's points line, in his five newest games. Game log is this season's averages, the 25/26 and 24/25 averages when he played those seasons, and the games in the sample, with the counts behind the charted stat. Filters shows **24/25**, **25/26** and **26/27**; more than one can be on, and at least one stays on. A season with no games for that player stays off the list, and 26/27 stays listed. Games offers **10** and **20**, and − / + still steps from 1 to 99. There is no All button. An old `n:all` link opens on 20. Filters apply first, then the newest 10 or 20 matching games. The chart shortcuts **Season**, **25/26** and **H2H** still draw every matching game in those seasons. Choosing **25/26** draws last season's games. Shot zones stay on 2026-27. The PTS, REB, AST, 3PM and R+A switches on the court chart that market for the player already in front.

The market, custom line, sample, chart filters, overlay, the column's game, stat and search, and the board's order are in the URL (`components/research/players/propsParams.ts`). Players loads the night's board and, when the address names one, that player's file. Another player's file is loaded when he is hovered, focused, highlighted in search or opened. While the page is idle it loads the top performers of the open night, two at a time. A file loaded ahead waits in memory and redraws the page only when it belongs to the open player or the one across from him (`visitedNightMark`). A visited night stays in the browser, keyed by date, with the name of the file it came from: a publish drops only the nights that changed. Returning to a night still held paints it from memory. The board writes its first 40 rows into the HTML and adds the rest once the page has started, the Game play list does the same with its newest 40 plays, and the chart does the same with a window of more than 12 games that is not chosen (`hooks/useStarted.ts`). A new revision refreshes the open page and the old numbers stay until the new ones arrive. Choosing a player keeps the stat and expands his game. Choosing a date keeps the stat and collapses every game. With no player in the address, Stand Outs name the night's board, or the game it is narrowed to: a high hit rate, a low one, and a soft defense. With a player set, they follow the player, the market and the sample and name only the chart and the zones. A zone finding opens Shot zones. A positional duel on Matchup links here with its stat already charted.

College Players (`/cbb/studio/players`) reads the two clubs' packed box files for the selected game (`getCbbClubBoxes`) and that night's packed props (`getCbbNightProps`). A final's roster is who played in that box. A scheduled or live game lists players who have already played in those clubs' saved boxes this season. A club with no saved box is absent, not a zeroed roster. A player with no posted line shows initials, his games played, and last 5, last 10 and season averages for minutes, points, rebounds, assists and threes. A missed game is not in the log. A missing figure stays blank. An empty sample reads "No games". A player with a posted line keeps that college header and roster, and draws the NBA chart, hit rate and Over/Under prices. Windows are L5, L10, Season and H2H. 2025 stays off. The lower tab opens on the game log. Shot zones, last season, injuries and projected minutes stay off. Grade stays null. A tap on Over or Under can add a college pick to the slip. A bare address opens the default night, the first game on that night with a saved box, and the player with the most minutes in that club's latest saved final. Search and Matchup's "Players in this game" keep their addresses. A lined player uses the chart's Stand Outs. An unlined player keeps last-five points against the season, once both samples have five games. When the night has lined players with a real sample, the side card can rest on Top performers. College Leaders ranks those same lined players.

### Stats and custom lines

`lib/research/stats.ts` defines every stat once: its labels, group, kind, period and search words. The menus, the board, the search and the tables all read it. There are 22 in five groups: **Main** (points, rebounds, assists, threes, free throws attempted, turnovers), **Combos** (the four sums, double-double, triple-double), **Defense** (steals, blocks, steals+blocks, fouls), **Fantasy** (PrizePicks and Underdog) and **Periods** (first-quarter points, rebounds and assists, first-half points).

- A game missing a count the stat needs is left out of the sample. A period stat leaves out a game in which he sat out that period. First-half points count when he played either quarter.
- Double-doubles and triple-doubles count points, rebounds, assists, steals and blocks. The chart draws a hit or miss mark for each game under "In 6 of 10".
- Both fantasy scores use 1 a point, 1.2 a rebound, 1.5 an assist, 3 a steal or block and −1 a turnover. A negative score draws an empty bar with its value. Turnovers, free throws attempted and both fantasy scores chart on a custom line: their posted lines come only from the Odds API, and that NBA pull is off. Fouls and first-half points also chart on a custom line, because neither provider lists them.
- The featured prop on Matchup and the court stays among the first eight stats, and only those add an unlisted player to a roster.
- `chartMarket.ts` picks one market for the column, the chart and Stand Outs. A stat nobody posted opens on a **Custom line** (`customLine.ts`, `CustomLineControl.tsx`): the half point nearest his last-10 average, or last season's. The stepper moves it a point at a time and **Reset** puts it back. It has no prices and cannot go on the slip. The **More** menu marks such stats "No line". **All markets** lists every posted stat and is hidden when there are none. A player with no usable game for the stat sees an empty state.
- Each opponent is ranked against each stat by what it allowed per game to his position in earlier games (`statDefense.ts`). Rank 1 allows the least. The board's DEF, the chart's filters and overlay, and Stand Outs use it.
- Leaders keeps its 1.5 minimum line for the first eight stats only. The others need eight games with a value.
- Files from an older publisher still open and offer only the stats they carry. College keeps its eight stats and its own chart behaviour; the additions are opt-in through `open` on `PropPanel`.

### Studio mockups gallery

`/nba/studio/mockups` (`features/studio/mockups/`) tries widgets out before they move onto a page. The page and the Mockups control in the top bar exist only on port 3002 at localhost, loopback, or a private IP. The docked card is left off.

- **Players.** Pregame, Live and More use five NBA players from the saved 2026-27 box scores. College switches the strip to five college players, each the leading scorer of a different club in the saved college season. The same player stays selected on every tab in a group. Switching to College drops an NBA id and opens the first college player.
- **One widget at a time.** A group opens on its first tab, which stays out of the URL. Every tab is either drawn or a "Waiting for data" card that says what it needs (`MOCKUP_WAITING` in `catalog.ts`).

**Pregame**

- **AI preview:** both clubs' records, last five and rest from the NBA widgets, then a one-line headline: the favourite's win chance, or the records when no line was saved, or when the win chance is from another date. Then sentences from those figures and each club's heaviest absence from Injuries, then the same prices as Odds and the same win chances as Win predictor (`mockupPreview`).
- **Scoring share:** his club's season totals as a donut, for points, rebounds, assists, threes made or shot attempts (`?dist`). Half width (`getMockupCast`).
- **Health:** rest for both clubs before his game, from the saved schedule. Full days off are drawn as a four-segment battery (a back-to-back lights one, three days or more fill it), with a sentence and the eight days before the game. A club with no earlier game this season says so and gets no battery (`getMockupRest`). Injured minutes stay on Matchup's Injuries.
- **Win predictor:** each club's win chance from the saved moneyline with the vig taken out, to a tenth, as a ring, with a note that this is the market's view. When the two clubs' colours are too alike, the other club's arc is grey (`getMockupWin`, `pairAccents`).
- **Last five:** each club's five finished games before that matchup, with the opponent, the score, and whether they covered (`getMockupLastFive`).
- **Odds:** the three saved prices for that matchup, then the open and the latest under each market when both saves exist (`getMockupOdds`).
- **Lineups:** both clubs' starters, each with his points, rebounds and assists, under Matchup's sample switch (`?window`). A Confirmed or Expected label sits with each club, and Expected adds "Not locked in". A club that has not listed its starters says so (`getMockupLineups`).
- **Comparison:** Team comparison, the same widget as Matchup's Lineups: Radar or Lines (`?compare`), the offense Lines puts first (`?attack`), and the sample (`?team`) (`getMockupComparison`).
- **Injuries:** Matchup's injury cards for both clubs: each player's minutes and points per game, and how his club's leading scorer has done without him when both sides have three games. A final has no saved report and says so (`getMockupInjuries`).
- **Teams (Team selector):** every game on the night of his game, as logo pairs, away then home, earliest tip first. Each logo sits in the page's framed tile. His pair is filled, and each pair shows its tip time (or Final and the score). Tapping a pair opens that game on Matchup (`getMockupNights`).

**Live**

- **Game:** his club's latest final from the saved play-by-play, all as of one playhead (`?play`).
  - It shows the score and margin and a scoring summary with each club as a row, a column per period, and a Total column. Tapping a period moves the playhead to its last play.
  - The lead chart is drawn from his club's side: the same pair of colours as Odds fills above and below the tie line, so when the two clubs are too alike the home club turns grey. A basketball marks the playhead and the biggest run is banded and labelled. A click picks the nearest score.
  - Then his line, with minutes counted from the substitutions up to the playhead, the shot chart (`?shots`, `?result`) with the score and period over a dark court. Both or one club is the first switch; All, Makes and Misses sit under it. Him stays when a player is on the card. That same club switch also narrows the play list beside the chart, so one club shows that club's makes and misses on the floor and that club's plays on the right. A make is a filled mark and a miss is an X on the court. The play list shows the club's framed logo and the points a make scored, as +1, +2 or +3. Paint, mid-range and threes read as makes of attempts, with the make rate under them. Tapping a shot keeps every dot on the floor, marks that shot, and opens that play on the right with the plays beside it, so the list can be read from there without moving the playhead. The play list fills the height of the shot chart and the zones beside it, lists every play up to the playhead with the newest at the top, and scrolls. The first HTML holds the newest 40 plays, and the rest join once the page has started. Makes, Misses, Scoring and Rebounds narrow the list. A search finds a player by name or initials, a synonym such as board for a rebound, or any words in the play. On a live Matchup the club with the ball has its night-strip score filled in that same Odds pair. Team stats (two columns of figures with the leading club's figure filled, fewer turnovers and fouls leading, and the rows after the first six folded behind Show all), and the box score for one club at a time (`?box`), starters then bench, with a headshot on each row and MIN, STL and BLK. An Advanced switch keeps MIN and adds plus-minus, eFG% and TS%, counted from the same plays.
  - Minutes, steals, blocks and the other team figures are counted from the saved plays and the saved starters (`getMockupLive`).
- **Standings:** both clubs' conference rank, record, home, and road, then each club's whole conference (rank, W, L, PCT, GB and streak) worked out from the saved finals before the game, with both clubs highlighted. A game between conferences shows both tables (`getMockupStandings`).

**College**

- **Drawings shared with NBA:** Scoring share (both clubs side by side, full width, each over its saved season), Health, Win predictor, Last five, Standings (the two clubs only), Odds and Game. Game's periods are halves (H1 and H2), and its shot chart says the spots were not saved. Each uses its college getter. A ranked club's AP rank sits before its name on every college drawing that already prints the name: Scoring share, Health, Last five, Standings, Odds, Bench, Top 25, Venue splits and the AI preview. The rank is from the last poll published before that widget's tip. An unranked club keeps its name with no number. Abbreviation-only marks stay as they are.
- **Lineups:** his club's latest final, with one club's starting five (`?five` switches club) beside both clubs' per-game figures from the saved games before it. Each starter's card shows points, rebounds and assists for the chosen sample (`?window`: H2H, L5, L10, L20 and the season), from the games before that final. A missed game stays out. A sample with no games stays blank, never 0. The comparison does not follow the sample switch. A figure with fewer than three saved games reads Not enough games, or Not saved with none, never 0 (`getMockupCbbLineups`).
- **Bench:** starters against the bench for both clubs (`getMockupCbbBench`).
- **Top 25:** each club's AP rank badge from the last poll published before tip, then four tiles counted from finals before tip. A final saved as 0–0 has no score and stays out. The tiles are: the record against Top 25 opponents, the record against unranked opponents, the best win (the highest-ranked opponent beaten, ranked as of that game) and the overall record. The games against ranked opponents stay listed under the tiles (`getMockupCbbTop25`).
- **Venue splits:** home, road, and neutral records, each with the club's points per game at that venue and a bar scaled to the club's best venue. Neutral counts only games whose saved flag is true, and the footer adds Neutral site when his next game's flag is true. A venue with no games reads "No games" (`getMockupCbbSplits`).
- **AI preview:** the Pregame drawing, written from the college widgets, with no injury sentence. Clubs are named by school ("Gonzaga visits Michigan St"). A neutral-site game "meets at a neutral site", and its headline without a line reads "vs.".

**More**

- **Line movement:** waiting for data.

**Waiting for data**

- **Line movement:** needs price snapshots saved through the day. Today only the opening and latest prices are saved.
- **College injuries** has no tab until there is a college injury source.

## Phone

Studio and the map are phone-first. Every change follows the phone rules in [`docs/PHONE.md`](docs/PHONE.md): the widths to check, the most the fixed bars may take, the size of a tap target, nothing cut off, one area that scrolls, fields that do not zoom. Where things stood when that work began, and which phase fixed what, is in [`docs/phone-baseline/`](docs/phone-baseline/README.md). The phone tests (see "Tests") hold every page to those rules and to the list of problems still open. Every website change is done when `npm run check` passes. `npm run verify` is also required when a changed file can affect what a page draws or how it lays out; it builds afresh and runs `check` and the phone tests. `.cursor/rules/mobile.mdc` names those paths and says what to do when a test fails.
## Folder map

```
src/
  app/                    Routes only. Each file loads data and hands it to a feature.
    layout.tsx            Fonts, metadata, URL-state adapter
    not-found.tsx         An unknown league or page
    manifest.ts           The installed app: name, start page, colours, icons
    apple-icon.tsx        The iOS home-screen icon (180px)
    app-icon/[size]/      The manifest's icons (192, 512 and a maskable 512)
    globals.css           Design tokens and the few global styles
    [league]/
      layout.tsx          Passthrough, so a route group can opt out of the shell
      (studio)/           Full viewport, Studio's own frame. layout.tsx loads the display face,
                          wraps everything in ThemeScope and renders StudioShell once;
                          not-found.tsx and error.tsx draw inside the frame
        studio/           Games cards
          matchup/        One game: Pre-game research, Live while an NBA game is on, and Post-game when it is over
          players/        Player props, shot zones and the game log
          leaders/        Leaders
          team/           One club: record, next game, result chart, log and ranks
          map/            The full-page map
        @standouts/       Studio's Stand Outs: one file per Studio page, plus default.tsx
        @rail/            The side card's resting list: Players top performers, Matchup standings; Matchup still opens on Stand Outs; default.tsx is empty on every other page

  components/
    ui/                   Building blocks with no knowledge of sports: Button, Badge, Tabs
                          (ButtonTabs), SegmentedControl, ToggleChip, Sheet and LazySheet
                          (loads on first open), BottomSheet (the phone sheet: grab handle,
                          one title row, swipe down to close), CloseButton (the 44px ×), PhoneFold
                          (folds its content under a toggle below 640px only) and phoneLook (the
                          phone look: which sheet, and touchClass for shared controls' tap sizes), SheetPicker
                          (one row that opens its choices as a sheet), SideScroller (a sideways row that opens at
                          either end and fades on the side with more; holdEnd keeps it at
                          the end while its box resizes) and useScrollFades (the same fade
                          for any sideways scroller, and useKeepInRow, which keeps the chosen
                          tab in view; fadeStart={false} leaves a sticky first column sharp), OptionalChoice (chips where one or none
                          is on), Skeleton, EmptyState, StandOutList (with standOutRows and useStandOutRows);
                          ThemeScope (the design's token values, and where its pop-ups portal to);
                          AnchoredPopover (a popover whose body, AnchoredPopoverBody, loads on first use);
                          useHintPopover (hover and tap for a hint) and HintButton (a small control
                          that explains itself on hover, focus or tap);
                          Term (an abbreviation with its meaning on hover or tap); ChoiceMenu (a button that
                          opens a short list, or a bottom sheet on a phone) and ChoiceList (its options,
                          each a ChoiceRow that may lead with a mark); MultiChoiceList and
                          MultiChoiceRow (options ticked together, in ChoiceMenu's body, with
                          MultiChoiceFooter in its footer); Stepper (a value between minus and
                          plus); LoadMore (the end of a list drawn in batches);
                          SectionNav (shortcuts to the sections of one page); searchInput
    shell/                The side panel, the search above it (StudioFinder) and what Studio's frame shares: CollapsiblePanel, panelStore,
                          panelBoot and PanelBootScript (the panel that opens and closes),
                          PanelButton and SlipCount (the buttons that open it), PanelHeading
                          (the panel's title and hint), HeaderChoiceGroup (the top bar's pills),
                          ContextBar (the date › game › player row), recentStore (the player last
                          researched and the last matchup view) and recentPlayer (whether that
                          player belongs to the night in view); icons (the line icons)
    research/             Price parts: PriceButton (a price with its saved fill and check, and
                          the Best tag when the data marks it best), SlateOddsCell (one slate price:
                          the line over the odds), RuledOutChips, InjuryMark (the bandage beside a questionable, doubtful or ruled-out player, and the counts on a folded group), BestTag, ResearchMatchupLink
                          (the quiet "Research matchup →" pill), FormTicks (over and under ticks)
                          rateTone (the colour of a hit rate), sideTone (green Over, red Under) and
                          statChoices (stats as grouped menu options);
      court/              The court Studio Matchup's Court draws: TacticalCourt, CourtLineupTokens
                          and CourtDuelOverlay
      map/                BroadcastMap, the flight map, with MapFlights, MapDeparture, MapArenas, MapTips,
                          the zoom (useMapZoom, MapZoomControls) and byMouse (hover for a mouse only),
                          MiniFlight, MapGameCard and MapGameLines (a team's line and the trip,
                          cut short on the card or wrapped); the map page draws it
      players/            Studio Players' chart column, shot zones and game log;
                          CourtCompareStage with SpatialCourt and ZoneList under a stage below 448px;
                          CourtDeltaPanel, the A against B card, with CourtDeltaStats and
                          CourtDeltaActions; zonePreview, the hover preview of a zone; propsParams and usePropSelection; useStepKeys
                          in `hooks/` steps through the column's players. College Players is the same folder:
                          loadCollegePlayers, StudioCollegePlayersScreen, CollegePlayerRoster
                          and CollegePlayerDetail
      prop/               The player prop panel: PropPanel (controls, markets drawer, chart) with
                          StatTabs (with the More menu), CustomLineControl, PropChartArea,
                          PropControls, MarketsList, PropSides (Over and Under prices),
                          FilterDrawer with FilterRange (the dual slider, typed bounds,
                          Challenging and Favorable), RankWindowSwitch (All, L5, L10, L15),
                          SampleControls (seasons and game count), FilterSearch with searchOffer
                          (what a phrase would do), FilterChips, RankChips (the three headings),
                          and PropLogChart with ChartOverlays (the Add to chart toggles; below 448px
                          of the card, L10 fits without scrolling and the Line sits under the bars)
    preview/              PreviewChrome: the wordmark, the placeholder mark (until there is a logo),
                          the Styles switch (Studio, and Broadcast for the full map;
                          `styleSwitchHref` in `lib/preview.ts`)
    media/                TeamLogo, PlayerAvatar, BookBadge (a sportsbook's tile) with
                          sportsbooks.tsx (the books it reads), useImageStatus (falls back when an
                          image fails, even before hydration), and imageUrls, the one file that
                          builds image URLs

  features/               One folder per part of the product. Components here know the domain.
    studio/               The Studio design, one folder per screen:
      shell/              StudioShell (the frame), StudioHeader (the top bar), StudioSports
                          (the sports beside the wordmark; NBA and CBB open that league),
                          StudioLeagueMenu (the phone's mark: the sports, Games and the leagues),
                          StudioTheme (the browser bar's colour),
                          StudioNav and studioNavItems (rail and phone tab bar), StudioPageHeader
                          (every page's header: date › game › player, a row under
                          those crumbs, section tabs, the fold on a phone), StudioPanel and StudioPanelButtons (Studio's
                          look over the shared PanelButton), StudioSlip,
                          StudioStandOuts (picks the list for the date, or the game,
                          sample and stat, in the URL; on Matchup the overview
                          paragraph sits above that list),
                          StudioSkeletons, StudioPending (the page a tap is opening, and the
                          line under the top bar while it loads), DataRevisionListener
                          (asks for the published revision and check times every 15 seconds while the page is
                          visible, and refreshes the page when it is higher, without blanking
                          the player already on screen)
      shared/             What the screens share: styles.ts (title, card and label classes),
                          DataAge (how old the prices are), DataPulseProvider (its times and clock),
                          OddsButton (Studio's size of the shared PriceButton, and
                          studioOddsLook for the shared SlateOddsCell),
                          StudioSlateGrid (the slate's columns and the board header),
                          StudioTipMark, StudioLiveMark (the filled Live pill), StudioSearchField, LastFiveLists (both clubs' last five),
                          Top25Club and SplitsClub (one club's Top 25 record and venue splits),
                          StandingsLists (both clubs' conference rank, record, home, and road),
                          ConferenceTable (one conference: rank, W, L, PCT, GB and streak,
                          the selected club filled and the other club in the game shaded),
                          ConferenceTables (one table, or two side by side from 672px),
                          teams/TeamSelector (the night's games as logo pairs in framed tiles),
                          teamAccent (a team's colour on a card, pairAccents
                          for two clubs on one chart, and matchupAccents so
                          Matchup greys the same club on Odds and Team comparison), ring/SplitRing (shares of
                          one ring with a figure in the centre), WinRing (two clubs'
                          shares of one ring, for the win chance), bench/BenchClub
                          (one club's starters against bench: the ring, bench points
                          and bench/BenchBars),
                          SampleViews (one block per sample, shown by its switch
                          before scripts attach; with `first`, only that block is in the
                          first HTML and the rest follow once the page starts), SampleFigures (PTS, REB and AST
                          for one sample), SampleControl (H2H, L5, L10, L20 and
                          the two seasons; College Lineups leaves last season off),
                          RankedName (a club name, with its AP rank in front when
                          the poll ranked it),
                          lineups/ (StarterCard: a starter's headshot, name,
                          position and SampleFigures; LineupTeamMark: the club
                          over its starters; LineupStatus: the Confirmed or
                          Expected starters badge, with "Not locked in";
                          StarterList: a club's mark, what sits beside it and
                          its StarterCards),
                          preview/ (PreviewText: the headline, then the sentences
                          in a PhoneFold; StandOutOverview: Matchup's overview as
                          one paragraph in Stand Outs),
                          injuries/ (InjuryReports: both clubs' InjuryReportCard on
                          one minutes scale; InjuryRow: a player's reason, averages
                          and the leading scorer without him),
                          share/ (ShareFigure: the multicolour ShareDonut and the
                          table of names, totals and percents; shareSlices paints
                          the named slices and the grey rest),
                          comparison/ (TeamComparison: Radar | Lines over the
                          L3, L5 and season samples; TeamRadar, TeamRanks,
                          TeamLines with its Swap, and RankRow over CompareRow,
                          the shared figure, bar, figure row. Below 384px of the card a
                          row's label sits over the figures and the bar),
                          useMatchupHref (adds the remembered matchup view)
      games/              StudioGamesScreen and StudioFaceOffCard (one game on the board).
                          College adds StudioCollegeGamesFilters: Top 25, Has a line,
                          Close and National TV when that night has them, and Conference
      map/                StudioMapScreen and StudioMapList: the full-page map at
                          `/studio/map`, with the night's games and odds on the left;
                          on a phone the list or the map, and StudioMapSheet (the chosen
                          game's card under the map)
      matchup/            StudioMatchupScreen (the page), StudioCollegeMatchup (college research cards), StudioCollegeLineups (both college fives on a wide card, paired by G / F / C; a narrow card switches clubs), StudioMatchupTop (the context row),
                          MatchupNightBar (the night strip: starred games, the headline score, the rest of the night),
                          NightStarButton (stars the opened matchup),
                          nightPinStore and useNightPins (the games starred on this league and night),
                          StudioMatchupBar (the sticky section row), useMatchupSections (shortcuts,
                          scroll tracking, restore), MatchupSection (a section's frame),
                          matchupOptions; one file per section:
                          StudioMatchupOdds (StudioMainLinesCard: the prices, the open
                          under each price when both saves share a book, each club's
                          conference rank, home, and road, the vig-free win chance,
                          rest, and last five; OddsDesktopSplit, OddsClubColumn
                          and OddsClubForm put the clubs in two columns, each
                          with its own prices and a folded recent-form list (last eight days, or last five games), and the win
                          ring with no tile from a 48rem card), StudioMatchupCourt (StudioCourtField
                          with TacticalCourt; below 448px the tokens are still headshots and
                          CourtDuelList opens the duels), StudioMatchupLineups (with
                          PositionalDuelMatrix, which draws shared/lineups'
                          LineupStatus and StarterCard, with each position over
                          its pair below 480px of the card, and shared/comparison's
                          TeamComparison),
                          StudioMatchupPlayers, StudioMatchupShare (a shared/share donut
                          for each club), StudioMatchupBench (a shared/bench card for
                          each club), StudioMatchupInjuries
                          (shared/injuries/InjuryReports) and StudioMatchupGame
                          (the opened final's saved tape, drawn with GameMock). Each injury card keeps the list and adds the
                          weighed minutes, with a bar scaled to the other club. shared/SampleFigures
                          draws PTS, REB and AST: `rows` in a
                          lineup card under 6.75rem (a label and value each), the three-column
                          stack from there
      players/            StudioPlayersScreen: the board when the address names no player, otherwise the chart beside the column of games. PlayersNightPaint is that frame and PlayersCenter the board or the chart. usePlayersColumn holds the moves between games and players. ColumnOdds draws a line with its prices for the roster and the search, and ColumnForm the form of a row without one. RowMark lays an injury mark over either row, and FoldedPlayersButton opens the players without lines. search/ has what both searches share: usePlayersSearch, useSearchKeys, SearchField, SearchChips, SearchHit, SearchHitList, SearchNotes, Emphasized and ClubPair, with useColumnSearch and heldSearch keeping the column's search across players. column/ has PlayersColumn, ColumnHeader (ColumnStatMenu, ColumnGamesMenu, ColumnMenu), ColumnList (ColumnGameList, ColumnGameTile, ColumnGameHeader, ColumnRoster, ColumnPlayerRow), ColumnSearchResults, useColumnBody, useRevealInColumn, useResultsScroll and ColumnSheet. The first paint carries the board rows and the named player's research; another player's file is loaded when he is hovered or opened. visitedNights keeps six nights in the browser by date and file name. prefetchNights loads the top performers while Players is idle, and whoever a hover, focus or highlighted search hit would open. A refresh keeps the last good chart, prices and Stand Outs until the new numbers paint, and drops only the nights that changed. PlayersPending is the named person, or a loading board, while another night loads, and the loading chart while a same-night player is still waiting. board/ has PlayerBoard, PlayerBoardRow, BoardBars, BoardHeadings, BoardToolbar with BoardMenu, BoardGamesMenu, BoardStatsMenu, BoardSampleMenu and BoardSortMenu, BoardSearch, BoardSearchStrip, BoardEmpty, useBoard and useBoardRows (batched rows and scroll restore). PlayerGameBar is the closed matchup, labeled Next Game
                          (`components/research/players/`) in Studio's price look; PropsStandOuts
      leaders/            StudioLeadersScreen with LeadersControls (sample, market, Grade A
                          only, search), LeadersMarketMenu (the grouped NBA menu),
                          useLeaderBatches and LeaderRowView (rank, player, matchup, hit rate
                          coloured green from 80%, amber from 60% and red below, grade
                          and price, with no book mark; the player column opens his page).
                          From the list's @2xl a row is one grid row (leadersLayout); below
                          it, two lines: the player and hit rate, then the grade and a
                          full-width price, so the line and price always show whole.
                          leaderRowsStore unpacks the night's rows once for the list and
                          StudioLeadersStandOuts. The first HTML carries 40 rows
      team/               StudioTeamScreen (the NBA page), StudioCollegeTeamScreen (the
                          college page), TeamChrome, TeamFigures, TeamResultChart, TeamGameLog,
                          TeamRanks, TeamStandOuts, loadTeam and teamParams. Search opens it;
                          the next or last game opens the matchup
      mockups/            The local widget gallery (see Studio mockups gallery). MockupsScreen
                          draws the page, with the player strip in MockupPlayerStrip and each
                          widget's row in useMockupRows. catalog.ts lists the groups, tabs,
                          titles and the reasons a tab is waiting for data; drawn.tsx maps a
                          tab to its drawing in widgets/ (college-only parts in
                          widgets/college/); MockupWaiting is the card for a waiting tab.
                          mockupParams.ts holds its URL state. Served only on port 3002 at a
                          local host (`localWorkbench`)
      studioParams.ts     The URL state of every Studio screen. useLoadedMatchup keeps the loaded
                          night on screen until the next one arrives
    slip/                 Research slip: slipStore and useSlip (the saved picks), legs and
                          featuredOverLeg (the leg builders), slipCopy (the slip's titles,
                          counts and empty state). StudioSlip draws it

  lib/
    research/             The maths. Pure functions, no React, fully unit tested.
                          knownGame.ts is one made-up game for those tests. No page loads it.
                          benchDepth.ts is Matchup's Bench: starters against bench per game over
                          the last 10 or the season (games come from fixtures/nba/realBenchLoad.ts).
                          clubShare.ts is Matchup's Scoring share: each club's boxes before this
                          game, packed on the Matchup night file (games come from fixtures/nba/realShareLoad.ts).
      standOuts/          What stands out on each page, positives and concerns: slate.ts (Games),
                          studio/matchup.ts (Matchup) with viewKeys (the keys a slot files its
                          lists under), playerMarket.ts (a player's chart and zones), playerBoard.ts (the filtered board, when no player is named),
                          leaders.ts (Leaders), team.ts (a club); wording.ts (the sample and record phrases every
                          finding uses); gameLines.ts and props.ts (line records and featured
                          props); lineups.ts (recent form); signals.ts (recent form and the split
                          without a teammate); splits.ts (the zone findings); injuries.ts; targets.ts
                          (what a finding points at); studioLists.test.ts checks every list the
                          side panel can show
      studio/             The Studio screens' maths: duel edges, scoring share, club share, leaders, the radar,
                          preview (the headline and sentences for Matchup and the gallery),
                          conferenceTable (each club's whole conference before a game: rank,
                          W, L, PCT, GB and streak, ranked as mockupStandings ranks Matchup),
                          liveSummary (the gallery Game's scoring summary, starters and bench,
                          the lead from his club's side, the biggest run, the nearest score),
                          mockupUsage (College Scoring share: both clubs in the next game, each
                          with its season totals and game count),
                          collegeLineups (College Lineups: starters in a final, pairing
                          both fives by G / F / C, per-game club figures on each sample
                          before it, the rows with their bars and the edge line),
                          collegeRanks (national ranks for those club figures, from
                          the packed club-game totals),
                          collegeMatchup (college Matchup research from boxes, season finals,
                          polls and a final's tape), nbaGameLive (one NBA live or final, its saved
                          plays and the played lineup, as the Game card's MockupLive; blank
                          play names are filled from that lineup and the play text),
                          collegeClub (shared college club finals,
                          Top 25 and venue splits), collegeTeam (college Team last five,
                          box lines and figures), collegeTape (fills a live tape's shot
                          flag and names from the play type and that game's box),
                          tip windows, slate cells, the injury boost, the order of a player's props,
                          and breakdownLabels (zone, shot and play names, and which breakdown
                          view shows a stand-out's target)
      studio/nightGameLabel.ts A night's game in words: its tip, score and spoken name
      studio/leaderBoard.ts Packs a night's Leaders rows, naming each club once
      studio/matchupForm.ts Both clubs' form, standings and rest for one game, worked out on the
                          server so the page does not carry the season's games
      standOuts/packStandOuts.ts Several Stand Outs lists with each finding written once
      linePath.ts         The Matchup Odds open caption for each price, or the one line
                          when the opening save and the latest save cannot be compared
      broadcast/          Maths Studio and the map took over from the first Broadcast design:
                          slate filter, prop log, prop queue, duels, court spots (where the starters
                          stand and how big their tokens are) and the props data (broadcastProps: the
                          board, who a named player is and his partner, which market it charts).
                          playerBoard.ts is the Players board: one row per featured prop, the
                          last-10 bars and the five performers. playerNightView.ts keeps those
                          rows and only the named player's research for the first paint, and
                          readNightRows gives each row its injury mark.
                          boardFilters.ts reads and writes the board's filters, boardSample.ts
                          works out a sample from the packed log, and boardProps.ts expands,
                          filters and sorts the props. unlinedForm.ts is what a row without a line shows.
                          playersColumn.ts is the games in the Players column, which one is
                          expanded or narrowed to, its header, the stat in use, and the address
                          change for each move. columnRoster.ts groups a game's players by club
      propPrices.ts       A prop's line with its over and under prices, or Yes alone, as text, and its book
      injuryMark.ts       Which injury statuses mark a player, in which games, what the mark says
                          and the order of marked players without a line
      teammates.ts        The rotation the chart's teammate filter offers, and who played or sat
      propBooks.ts        The fixed order of sportsbooks a player prop is shown from
      stats.ts            Every stat: labels, group, kind, period, search words and its value
      chartMarket.ts      The one market the column, chart and Stand Outs read
      customLine.ts       Where a custom line starts and how it steps
      propWording.ts      How a line and a pick are worded on every surface
      logColumns.ts       The game log's columns for a stat
      statDefense.ts      Each opponent's rank against each stat, packed one character a stat
      oppFilterRanks.ts   Entering opponent ranks for the chart filters, packed one character a rank.
                          All is season to date. L5, L10 and L15 use that many earlier games
      playTypeRanks.ts    Each club's season rank against eight play types, packed the same way
      logFilters/         The chart's filters: definitions, each chip's figure, the choice, what it
                          keeps, teammates and the address. Import them from logFilters.ts
      filterSearch/       The filter search: lex (pieces), vocabulary (words), bind (figures to
                          filters), parse, applyQuery, rank (chip matches) and coverage (seasons
                          with data). Import them from filterSearch.ts
      filterNights.ts     Team nights those ranks are built from: defensive rating, pace, attempts, pull-ups and zones
      sample.ts           The sample windows, how many games each takes (SAMPLE_WINDOW_SIZE),
                          and their labels for every switch (SAMPLE_LABELS, sampleOptions)
      propWindows.ts      The Players chart's windows (L5, L10, season, 25/26, head to head)
                          and each one's hit rate. L5, L10 and season use the seasons Filters
                          has on. 25/26 is last season. Head to head counts every saved season.
      team/               One club's nights, the chart windows, win, cover, over, and the streak
      streak.ts           A run of wins or losses from newest-first results (team page and standings)
      logHeadline.ts      The one sentence over a player's chart
      zones.ts            The five shot-zone labels (`COURT_ZONES`) and `zoneRows` for the
                          list under a narrow court; zoneShade.ts paints a zone from the
                          opponent's defensive rank
    map/                  The map's maths: projection, the state a visitor leaves (stateMark), flight arcs, college placement
                          (collegeMap: campus dots, home-campus flights, neutral flights to the saved venue), the flight tip and the
                          travel line (miles and time-zone shift), miniFlight (one trip cropped
                          for a small drawing), zoom (scale and position kept on screen, zooming
                          around a point); NBA arena data stays in arenas.ts; college campuses and venue cities stay in cbbPlaces.ts
    glossary.ts           Plain-English meaning of every abbreviation, stat code and grade
    color.ts              Contrast maths; themeContrast.test.ts checks every palette's text
    search/               Search, shared by the box above the panel and both Players searches.
                          normalize.ts folds text and marks matches, fuzzy.ts measures typos and
                          sound-alikes, aliases.ts holds nicknames, club slang and query words,
                          match.ts scores a word against a name. catalog.ts is the box above the
                          panel. parseQuery.ts reads a Players query, slateIndex.ts and
                          slateMatch.ts index and fit it, slateSearch.ts ranks and groups the
                          results, keptSearch.ts carries a search across players, boardSearch.ts turns them into board rows, suggest.ts offers near names, and searchTarget.ts picks the
                          night an off-night result opens on. destination.ts picks the game a
                          search row or a standings row opens, and trending.ts ranks the night's
                          players by how far their last five sit from their season
    routes.ts             Every in-app URL is built here, with Studio Matchup's sections
                          (STUDIO_MATCHUP_SECTIONS) and each page's defaults
    preview.ts            Which style a page belongs to, and where the Styles switch leads
    activeSection.ts      Which section of a page is in view
    headerCollapse.ts     When a page header's first row folds or opens while scrolling
    sheetDrag.ts          Where a dragged bottom sheet sits, and whether letting go closes it
    navPending.ts         Whether a tap on a link opens another page in this tab
    scrollMemory.ts       Where each page was scrolled to, for Back
    listScroll.ts         The area that scrolls a list, and keeping a row in view
    appColors.ts          Studio's Original bar and page colours for the manifest and the
                          browser bar; appColors.test.ts keeps them equal to globals.css
    appIcon.tsx           The home-screen icon, drawn as a PNG with next/og
    slateDate.ts          Which slate date a page opens on
    dataAge.ts            "Checked 4 min ago", and when that becomes a warning
    slateGroups.ts        The date menu's phases, and the months inside each one
    slateTeams.ts         Which nights the date menu's chosen clubs play, and their record order
    realSlate.ts          The saved schedule's pinned night, and the night Games opens on
    format.ts             Dates ("Tonight" or the weekday, for date menus), names, signed numbers
    flash.ts              Lights up the spot on the page a stand-out points at
    cn.ts                 Class-name helper

  data/
    types.ts              The shapes every screen reads
    repository.ts         The only door between the screens and the data
    studioFiles/          The small files every NBA page reads: format (shapes, names, the
                          manifest), build (works each one out, including one tape per packed
                          live or final game), collect, pack (the copy in a deploy), storage (the bucket),
                          source (memory, deploy, Storage), fileDownload (how long Storage gets,
                          a second try, and one shared download per file, for both leagues),
                          olderNightPrices (under prices and books for rows published without them),
                          manifestDue (when to look for a
                          newer manifest), lookForManifest (the small revision file first, the
                          manifest only when needed), read (what repository.ts calls, including
                          one game tape), publish (which nights to build again, and when the
                          plays digest says the tapes changed)
    savedNba.ts           The whole save: from the JSON files, or the fallback copy in Storage
                          when a small file is missing everywhere
    dataPaths.ts          Where those files and the updater's own files live, and a secret
                          from the environment or `.env`
    updaterLock.ts        The one-row lock only the active updater may hold
    savedFiles.ts         Writes a whole save back out as the JSON files
    livePages.ts          Which fetched pages the updater keeps
    nbaLoadPolicy.ts      When that save is reused, and how long a read may take
    nbaSnapshot.ts        Packs and reads the fallback copy of the save
    supabaseEnv.ts        Reads the Supabase keys. The service role stays on the server
    supabaseClient.ts     The server `@supabase/supabase-js` client
    publishNba.ts         Seeds the tables from the JSON files
    tableChanges.ts       Which rows differ from the last copy written to the tables
    tableNeeds.ts         Which nights, vendor ids and priced games those rows name, so a copy looks up only those. A night being written also names every final on it, and the players on those games' props, so the closing prices can be written
    syncWait.ts           How far apart table syncs run
    propRota.ts           Which game's props keep-current asks for next: tonight first
    checkRota.ts          When tonight's odds, injuries and the next night's odds are due, and
                          which games are still open for a new price, and which past nights still
                          have a game to finish
    keepPace.ts           How long keep-current waits after a round: two seconds while NBA is live,
                          one second near tip, and until the next due clock when quiet
    closingPrices.ts      Keeps a started game's last price before tip, merges props by provider,
                          and dates a price move
    nbaStatFill.ts        Adds steals, blocks and the first two quarters to saved box scores
    nbaPropFill.ts        Adds the newer prop stats to past games from opening props
    oddsApi.ts            The Odds API's requests and shapes
    nbaOddsProps.ts       NBA fantasy, turnover and free throw props from the Odds API, and the
                          credit budget. nbaOddsPropsPull.ts can ask for the games due.
                          keep-current does not call that pull, so those four stats chart
                          on a custom line
    statRows.ts           The `stat_definition` rows and the `player_game.stats` column
    bookProps.ts          Every book's props for a game, grouped. bookPropsFile.ts saves them in one file a night beside the updater's pages
    sportsbookRows.ts     Each book's fixed id and row in the `sportsbook` table
    dataChecks.ts         When each price and the injury list were last confirmed
    syncNba.ts            Upserts those rows, records a price move, and writes the closing prices when a game is final
    nbaPlaysKeep.ts       NBA tape keep rules: live games and finals still due, live first, merge a grown tape, and checkpoint reuse
    nbaPlaysPull.ts       Fetch and save one NBA tape. The website never imports this file
    fixtures/nba/         The 30 teams, the book colours, the checked headshot names, and the saved schedule, Odds API lines, BallDontLie lines, lineups, box scores, injuries, active roster, team averages, pace, props, shot zones, standings, mockup plays and the headshot map. realRoster.ts adds players with props, marked players and the rest of the club to a game's lineup on Players. searchPlayers.ts is who search can find and on which club. searchAppearances.ts lists who was on each Players night. There is no second, made-up slate. The committed plays file stays the five gallery games; the updater writes every live game and every final onto `nbaDir()`
    fixtures/cbb/         The college league, the GOAT reducers, and the saved 2026-27 college seed the College mockups read: clubs, teams, games with the ESPN venue, box scores, standings, AP polls, odds, seed player props, and plays
    savedCbbLoad.ts       Loads the college save: the published `cbb-read` snapshot when keys are set, the saved JSON in tests
    cbbSchedule.ts        Turns the saved college teams, games, polls, standings and odds into Studio teams and games, with conference, AP rank before tip, Neutral, and the saved venue
    cbbStudioFiles/       College `shell`, `search`, `season`, `polls` and `club-totals` files, plus one club box, one game tape, and each night's props and Leaders, read from `cbb-read` or worked out from the save. Publish uploads only files Storage does not already have
    cbbProps.ts           Match Odds API college events to saved games and reduce player props
    cbbSnapshot.ts        Packs and reads the private `cbb-read` snapshot
    cbbPull.ts            Full D-I pull from NCAAB GOAT, with ESPN for the neutral flag and poll times
    cbbKeep.ts            College keep-current: the coming-week horizon, quiet clock, odds rota, started-game lines, and finals still missing a box
    studioFiles/publishRun.ts  The NBA publish keep-current and the CLI both call
    cbbStudioFiles/publishRun.ts  The college publish keep-current and the CLI both call

  hooks/                  useMediaQuery, useSheetSide (bottom sheets on phones), useHydrated,
                          useStarted (false until the page has started, for what is off screen),
                          useLocateStandOut, useSectionSpy (follows the section in view and
                          scrolls to one, below a sticky header if there is one),
                          useCollapsingHeader (folds a header row on a scroll down),
                          useSheetDrag (swipe a bottom sheet down to close it),
                          usePressFeedback (lets iOS show pressed fills), useNavigationPending
                          (the page a tapped link is opening), usePageArrival (a page fades in),
                          useScrollMemory (a page's scroll position for Back; scrollPageToTop),
                          useStepKeys (arrow keys through a list), useListKeys (arrow keys, Enter
                          and Escape in a search field)

scripts/
  page-check.js           The page check, run in the browser (see "Checking a page"); the
                          phone tests load it too
  build-studio-files.mts  Makes .studio-files/ and .studio-files-cbb/ for a build
  publish-studio-files.mts Publishes changed files to Storage (--full, --daily, --rebuild, --live)
  sync-supabase.mts       Copies changed rows into the tables
  bundle-sizes.mjs        JavaScript, CSS, fonts and HTML per page from a production build
  phone-build.mjs         Production build for the phone tests, from the saved JSON
  phone-server.mjs        Serves that build on port 3220 and stops with the test run


e2e/phone/                The phone tests (Playwright), configured in playwright.config.ts
  cases.ts                The Studio and map pages and sheets they check
  phoneTest.ts            Shared page setup: remote logos and headshots are not loaded, and each width keeps one page for several cases
  audit.ts                Opens a case, takes its screenshot when recording, runs the page check in phone mode
  knownIssues.ts          Problem keys, the comparison and the recording
  known-issues.json       The problems still open, per width and case; it only shrinks
  studio.spec.ts          One test per case and width
  homeBar.spec.ts         The tab bar and sheets clear a simulated home indicator
  header.spec.ts          The page header: a 44px crumb row, the games above it on Matchup, the fold, the chosen tab in view
  sheet.spec.ts           The bottom sheet: one handle and title row, a 44px close, swipe and Escape
  native.spec.ts          A tapped tab lit at once and the loading line, scroll kept for Back and
                          re-tap to top, the search keyboard and the tab bar stepping aside, the
                          sheet sliding out, the browser bar colour, the manifest and its icons
  fit.spec.ts             Names, lines and prices marked data-fit show whole; the L10 chart
                          fits without scrolling; shot-zone pills stay hidden with a zone list
                          under the court; Matchup court lists five 44px duels; the map
                          opens on its list on a phone, its card shows whole and its ×
                          leaves no game chosen, and a desktop keeps the list beside the map
  playersBoard.spec.ts    The Players board filters by games, stats and sample, sorts, searches,
                          loads more rows and comes back from a chart as it was left
  playersGames.spec.ts    Players games expand, collapse and narrow, the stat carries over,
                          Back restores them, and a desktop keeps the games beside the chart.
                          Each row's line and prices follow the stat, match the chart and fit
  playersSearch.spec.ts   The column's search finds a typo with a stat, a matchup and a player
                          on another night, stays after a pick, and works from the keyboard
  playersInjury.spec.ts   The injury mark on tap, hover, focus and the arrow keys, without opening
                          the player, a marked player added to the folded group, and every
                          reported player of a game, with those ruled out in red
  playersStats.spec.ts    The More menu, a custom line, the yes or no chart and its slip pick
  playersFilters.spec.ts  An old n:all link opens Filters on 20, with 10 and 20 and no All.
                          Opp Rankings opens, a ranking range is set, and the chart follows.
                          Challenging sets #1–10. L10 writes rw:l10
  playersTeammates.spec.ts Teammates lists the rotation, including one out tonight. With and
                          Without change the chart, and an old out: link still opens Without
  playersFilterSearch.spec.ts Search filters finds usage, dvp, back to back and a teammate,
                          and With or Without from that hit still changes the chart
  mapZoom.spec.ts         One tap on a flight chooses its game; the zoom buttons, a pinch and a
                          drag zoom and move the map, and a drag chooses nothing
  recording.ts            Clears and merges a recording around the run

docs/
  DATABASE.md             Planned database structure (not built)
  PHONE.md                The phone rules for Studio and the map
  phone-baseline/         Where the phone work started: what was found, by phase, and the
                          screenshots of every case at 360, 390 and 430px
```

### How data reaches a page

1. `scripts/keep-current.mts` (repo root) writes the saved JSON, then publishes the changed files. Live, normal and check-time publishes run in the updater process. A daily, rebuild or full pass still runs `scripts/publish-studio-files.mts` in a child, so a long rebuild does not stall a live round. It reads `PICKPILOT_DATA` when that folder is set, renews the Supabase lock every round, and does not publish without it. That builds only the nights that changed: a price, prop or lineup changes its own night; a result changes its night through the coming week; an injury, an average or the standings change today through the coming week. The league-wide files are built every time. Tape files are built when the plays digest changes, and kept as they are when it does not. On Railway it also restores `/data/cbb` from the college snapshot, fills that save when it is missing, refreshes yesterday through the coming week, pulls college player props from the Odds API, publishes the college `shell`, `search`, `season`, `polls`, `club-totals`, club box, game tape, props and Leaders files to `cbb-read/studio/`, and publishes `cbb-read/snapshot.json.gz` at most every 30 minutes. College publish uploads only files Storage does not already have, keeps those hashes if a run stops, and writes the snapshot after the Studio files are current. College scores and the coming slate write first, about every minute while a college game is live or near tip, and every five minutes when college is quiet. Tonight's college odds are asked every minute on the paid NCAAB limit; later nights take a slower turn. A started college game keeps its last line. Boxes and plays are asked only for horizon finals that still have none. Teams, standings, polls and ESPN flags stay off the score round. A refresh keeps one row per game: a date feed can return the previous Eastern night's late tip, and that row replaces the saved game with the same id. College runs in its own process, on the NCAAB allowance, so NBA scores keep their turn, including while an NBA game is live. After a college write the new files go up; when nothing else changed, only the check times go up, about once a minute. A college check-time publish sends the revision without loading the college save.
2. Each file is named by its content and never changes. New ones are uploaded first then `studio/manifest.json`, which names the current file for every night, and last `studio/revision.json`: the revision and when each price and the injury list were last confirmed. When nothing else changed, only that last file goes up, about once a minute. It never goes up while a change is waiting, or an old price could look freshly checked. A stopped run leaves the site on the previous save, and the next run carries on.
3. A server reads the small `revision.json` (kept for 3 seconds), and the manifest only when that names a newer save or cannot be read (`studioFiles/lookForManifest.ts`). A reader whose cookie is ahead gets both at once. The page then reads only the files it needs: from memory, from the copy in the deploy, then from Storage through a cache every server shares. A file request that fails or stalls gets a second one beside it, and readers of one file share that download (`studioFiles/fileDownload.ts`). A page waits 5 seconds for a file, then opens on the deploy's copy or the whole save. The download carries on for up to 15 seconds, so the next page finds the file, and a file Storage did not give is never kept in the cache. `npm run dev` waits 10 seconds, lets a download run for 30 and a manifest check for 10, and keeps files in its own memory without the shared cache. The newer of the Storage manifest and the deploy's own is used. When Storage does not answer in 0.8 seconds the page opens on the last manifest, and Storage is left alone for 15 seconds. An NBA page that wants one live or final game's plays reads that `game/{date}/{gameId}` tape (`getNbaGameTape`). Matchup on a live or final NBA game reads that tape for the Game section. A packed matchup source carries `lineupSource`, so Game names starters only from an actual lineup. The same night file carries each club's Scoring share from boxes before tip, beside bench depth. Plays stay off the NBA snapshot. When the packed tape is missing, that one game is worked out from `nbaDir()/real-plays.json`. College pages follow the same order against `cbb-read/studio/` and the `.studio-files-cbb/` pack. They never unpack `snapshot.json.gz` to draw the date menu. The snapshot is read only when a small file is missing everywhere. Plays are dropped before `shell`, `search` and `season` are built. Club boxes, game tapes, polls and club-game totals are packed from the full save. Matchup Lineups ranks from `club-totals`, not from every club box.
4. An open page asks `/api/{league}/revision` every 15 seconds while it is visible, and when it comes back into view, and refreshes once when the number is higher. The `data_revision` row in the database is an extra signal and not needed. The page also keeps the revision it shows in a short-lived `pp-revision` cookie. Each server holds its own manifest for a few seconds, so one that is behind that cookie looks again before it answers. If Storage does not answer, it can still give the older data until the next check. While an NBA Matchup is open on a scheduled or live game, it also asks `/api/nba/live/matchup` twice a second and updates Game, the header and the night strip without waiting for that full refresh. When that night says the opened game has tipped, the page leaves Pre-game and opens Live. Polling stops once the game is final. That ask looks for a newer save on each poll.
5. Each round, `keep-current` asks ESPN for today's scoreboard. Last night's game still being played is asked every round. Any other unfinished night of the last week is asked every ten minutes. A past night left as live is closed from that scoreboard when ESPN says the game is over. Live mode is a 2026-27 game still in progress today, or last night after midnight. A leftover live row from an earlier night does not skip odds. While an NBA game is live, it then asks for the live tapes and the odds for games that have not tipped, then publishes once. A live round waits out the rest of two seconds. College keeps its own clocks during that live window. After a live pass the updater writes remembered pages and counts the pass as progress. Those ESPN live reads do not name the BallDontLie allowance, so the first odds check still runs. That later-night turn prefers a night whose open games still lack both moneylines. A game with no posted moneyline stays blank. Railway keeps the BallDontLie odds check. `real-lines.json` stays the first choice when that Odds API row exists. A live publish writes the season scores and the live tapes, and leaves the night files for the next full round. A live tape refresh asks BallDontLie only for the last page once the earlier pages are saved. On 5 requests a minute, two requests stay for the next score and tape. After that it asks what `data/checkRota.ts` says is due: tonight's odds (every 4 minutes on 5 requests a minute, every minute on a paid limit), injuries (9 or 4), and the next night's odds (30). A paid round asks only for checks that are due, and props only for games whose turn has come. Later nights, standings and projected lineups take a turn when they are due. A later-night odds turn prefers a horizon night whose open games still lack both moneylines, and a game with no posted moneyline stays blank. When no NBA game is live, and tonight's odds and props are caught up, leftover allowance asks for one tape: a final that still has no tape or whose tape was held while live, last night first; quiet hours may take more than one, still one request at a time. Backfill waits until those current checks are caught up. It publishes at most every 45 seconds, or as soon as a live score or tape is saved. Near tip a paid round waits one second. Quiet hours wait until the next due clock, and never longer than 15 seconds. An answer that failed or stopped half way changes nothing and does not count as a check, and a game past its start time keeps its last price.
6. A page shows how old its data is. `lib/dataAge.ts` works it out on the server's clock and `features/studio/shared/DataAge.tsx` draws it: "Checked 4 min ago", or a warning after 15 minutes for tonight's prices, 90 for the next night's and 30 for injuries. A time that is missing reads "Check time not known". Started games show no age. `DataPulseProvider` holds the times and keeps counting when the connection drops.
7. `keep-current` asks for props one game at a time, in the order `data/propRota.ts` gives. One request brings every sportsbook BallDontLie has. All of their over/under lines for the stats the site shows go to `prop-books/{date}.json` in `balldontlieDir()`, off the snapshot (`data/bookPropsFile.ts`). `real-props.json` keeps one for each player and stat, from the first book in `PROP_BOOK_ORDER` that posts it: FanDuel, DraftKings, BetMGM, Caesars, Fanatics, BetRivers, betPARX, Bally Bet, Betway, Rebet, PrizePicks, Underdog. Double-doubles and triple-doubles are kept at 0.5 with a Yes price. For the newer counting stats a milestone stands in when no book has an over/under: the rung nearest even odds, kept half a point lower (2+ is 1.5) and marked `milestone`. A line only one book posts is kept. A saved prop without `book` is FanDuel's, and `pull-goat.mts` still asks only for FanDuel's on games already played. Tonight's games go round first (at most about 10 minutes old on a full night), and one check in six goes to later nights. Prices saved before tip carry `live: true`, and once a game starts nothing replaces them (`data/closingPrices.ts`). An answer that arrives after the scheduled tip is dropped, and the opening props are asked for only when a started game has no price from before tip.
8. Last night's game still being played is asked of ESPN every round, including while a game is live. Any other past night of the last week with a game not saved as over is asked every ten minutes. When ESPN says the game is over, the row is written final with that score. BallDontLie scores and then box scores follow when no NBA game is live: every round for last night's game that ran past midnight Eastern, every 10 minutes for any other.
9. When no NBA game is live and the key allows 60 requests a minute or more, `keep-current` fills steals, blocks and the first two quarters from `/v1/stats`, three nights at a time, newest first (`data/nbaStatFill.ts`). A game whose quarters disagree with its box score keeps them absent and is tried again an hour later, three times for an older night. Rewriting a night's box scores keeps what was filled. It then adds the newer prop stats to this season's past games from their opening props, leaving saved lines alone (`data/nbaPropFill.ts`). Once the backlog is done it builds every night again. `scripts/fill-nba-stats.mts` does both once for the committed files.
10. `keep-current` does not ask the Odds API for NBA fantasy, turnover or free throw props. Those four stats chart on a custom line from the saved box scores. The pull that would buy them (`data/nbaOddsProps.ts`, `data/nbaOddsPropsPull.ts`) stays in the tree, unused, so it can be turned on later. College player props still come from the Odds API when `ODDS_API_KEY` is set.
11. When no NBA game is live, `keep-current` also goes back for finished 2026-27 games with no box scores, tracking or ratings, three nights a round (`data/checkRota.ts`): every 10 minutes for the last week, every 6 hours for an older night. What the vendor does not have stays missing. Last night's pace, usage, shot zones and tracking are read as soon as its games are over, unless a game tips within two hours, and again half an hour after a try that came back short (`nightStatsDue`). Each morning after 6am Eastern it reads this season's play types from NBA.com (`scripts/play-types.mts`, 8 requests). An answer without all 30 clubs is refused and the last good ranks stay. That feed is unofficial and can change or be blocked.

`scripts/check-filters.mts` is a read-only check of the filters: it works every one out again from the raw rows, with its own code, for 20 players, every pair of filters and all 7 mixes of seasons, and must report 0 differences. `--player luka-doncic --filters "away,defRtg:21~30"` lists one sample game by game.

`publish-studio-files.mts --live` writes the season scores and the live tapes. `publish-studio-files.mts --full` builds every night again. Run it once after deploying a change to a calculation, or Storage keeps the old numbers for nights that did not change; `keep-current` also does it once a day in quiet hours. Raising `PUBLISH_BUILD` in `studioFiles/publish.ts` makes its next hourly check do the same, at any hour when no NBA game is live, for an addition older sites can ignore. A full pass removes files that nothing named on two passes at least 20 hours apart. Raise `STUDIO_FILES_FORMAT` in `studioFiles/format.ts` when a file's shape changes: the site then ignores older files and uses the deploy's until the next publish.

Supabase Storage itself needs the project's database, so nothing can be published while the database is down. Pages keep opening on the last data they had.

### The three rules that keep it tidy

1. **Pages get data from `src/data/repository.ts` and nowhere else.** Every function there is `async` and returns the types in `src/data/types.ts`. When the backend exists, each function body becomes a request and no page or component changes.
2. **Numbers are computed in `src/lib/research/`, not in components.** Hit rates, samples, filters, chart scales and leader rankings are pure functions with tests. A component receives finished values and draws them.
3. **Colours and type sizes come from tokens.** Use `bg-card`, `border-border`, `text-fg-muted`, `text-good-fg`, `text-label` and the others defined in `globals.css`. Do not put hex values or pixel font sizes in markup. Team colours are data.

### Themes and type scale

Studio's look comes from the token names in `globals.css`: `@theme` declares the root values, and `.theme-studio` overrides them for everything inside it. `ThemeScope` (in `(studio)/layout.tsx`) applies the class and gives sheets and popovers a portal container inside it, so a pop-up keeps the page's theme. Original and Harbor (`.studio-original`, `.studio-harbor`) set the colours on Studio's frame; the map and court sit on `stage`.

| Token | What it is for | Studio |
| --- | --- | --- |
| `text-caption` | Field labels, small notes | 12px |
| `text-label` | Controls, chips, secondary lines | 13px |
| `text-body` | Running text, prices | 14px |
| `text-name` | Player names | 16px |
| `text-title` | Card titles, team names | 22px |
| `text-headline` | Page titles | 28px |
| `text-score` | The opened matchup's score on the night strip | 64px, 52px below 640px |
| `font-display` | Titles and team names | Barlow Condensed |
| `bg-selected`, `text-selected-fg` | The chosen tab, filter or segment | White in Original, steel in Harbor |
| `border-indicator` | The underline on the active tab | As `bg-selected` |
| `bg-accent-soft`, `text-accent-fg` | The selected row, the current rail item | A tint of the accent |
| `text-menu-check` | The check mark on a menu's current choice (`ChoiceMenu`): the date, game and player menus | The accent |
| `bg-saved`, `text-saved-fg` | A price saved to the slip, with its check. Never green, which means best line | A lighter fill |
| `text-action-fg` | A quiet text action that is not a price, such as **Research matchup** | Light grey |

Nothing is set below `text-caption`. The fills that used to be raw white or black classes have tokens of their own:

| Token | What it is for |
| --- | --- |
| `bg-tint` | Chip fill, row hover |
| `bg-control`, `bg-control-hover` | A quiet button or count pill, and its hover |
| `bg-highlight` | A white chosen pill |
| `text-on-good` | Text on a green fill |
| `bg-scrim` | Behind an open sheet |
| `bg-away` | The away team's mark |
| `fill-stage` | The ground under the map and court drawings |
| `shadow-glow-away`, `shadow-glow-home`, `shadow-overlay` | A team token's glow, and the shadow under a floating overlay |
| `shadow-thumb` | A handle lifted off its track |

Words are sentence case. Studio uses Inter, and only its page titles, card titles and team names use the display face (`pageTitle`, `sectionTitle` and `teamName` in `features/studio/shared/styles.ts`). Abbreviations and grades are wrapped in `Term` with their meaning from `lib/glossary.ts` (`explain`, `explainStat`, `explainGrade`). A `Term` is a button, so it never goes inside a link or another button; where a grade sits in one, a line above the list carries the `Term` instead.

ESLint (`THEME_BYPASS` in `eslint.config.mjs`) fails any file in Studio's folders that bypasses the tokens: a hex class, `white` or `black` (`bg-white`, `text-black/60`), a Tailwind palette colour (`text-slate-200`), `rgb(…)` or `hsl(…)` inside an arbitrary value, `text-[Npx]`, a named size (`text-xs` to `text-9xl`) or `tracking-[…em]`. The folders are `features/studio`, `components/shell`, `components/research` and the `(studio)` route group. Hand-drawn SVG charts may still pass raw colours as attributes. `src/lib/themeContrast.test.ts` checks that Studio's text tokens, in both palettes, stay readable (4.5:1) on their surfaces.

A few shared pieces outside those folders still use named sizes: `text-xs` in `EmptyState`'s description, `SegmentedControl`'s md size, `Sheet`, and the site's not-found page.

To give Studio another palette, add a `.studio-<name>` block next to Original and Harbor and add the name to `STUDIO_PALETTES` in `features/studio/studioParams.ts`. Keep apostrophes out of comments in `globals.css`: the CSS pipeline can drop the rule that follows one.

## Where the prototype's code went

| Prototype | Now |
| --- | --- |
| `state` object, `setScreen`, `renderAll` | Gone. Routes plus URL parameters hold the state; React re-renders. |
| `renderHeaderState` | `features/studio/shell/StudioHeader.tsx`, `StudioPageHeader.tsx`, `StudioNav.tsx` |
| `renderGameBoardScreen`, `renderGameCardComponent` | `features/studio/games/StudioGamesScreen.tsx`, `StudioFaceOffCard.tsx`, `shared/StudioSlateGrid.tsx` |
| `openGameResearch`, `selectGameSection`, `renderGameResearchScreen`, `renderGameSectionBody` | One page with sections: `features/studio/matchup/`, linked with `routes.studioMatchup` |
| `renderWindowControlComponent`, `setWindowScope` | `shared/SampleControl.tsx`, with the URL state in `studioParams.ts` |
| `setMatchupDirection`, `setTeamCompView` | Team comparison in Lineups (`features/studio/shared/comparison/`): `?compare` is the view and `?attack` the offense Lines puts first |
| `renderPlayerWorkspaceScreen`, `renderHeroChartSection` | `features/studio/players/StudioPlayersScreen.tsx`, `components/research/players/` and `components/research/prop/`; scales in `lib/research/chart.ts` |
| `renderLowerPlayerModules` | Shot zones and the game log in `components/research/players/` |
| `renderFilterToolTray`, the filter chips and `SUGGESTED_FILTERS` | Not in the site. Studio has no filter drawer |
| `STAT_FAMILIES`, `getStatValueForGame` | `lib/research/stats.ts` |
| `renderLeadersScreen`, `HIT_RATE_LEADERS_DATA` | `features/studio/leaders/`; rows computed by `getRealLeaders` in `data/repository.ts`, filtered and ranked in `lib/research/studio/studioLeaders.ts` |
| `renderDockedBetSlip`, `toggleBetSlipDock`, `toggleQuickBetSlip` | `features/slip/`, shown in `features/studio/shell/StudioSlip.tsx` |
| `renderTeamBadge`, `renderPlayerAvatar`, `NBA_TEAM_LOGOS`, `NBA_PLAYER_IDS` | `components/media/`, `data/fixtures/nba/teams.ts`, `headshots.ts` |
| `NBA_GAMES`, `MATCHUP_TEAM_STATS`, `GAME_PLAYERS`, `TATUM_GAMES` | The saved files in `data/fixtures/nba/` |

## What changed from the prototype

Fixed:

- **Nothing on screen is typed in by hand.** Hit rates, the slip count and leaders are computed from the game logs, so they always agree with the chart. Two prototype figures changed as a result: Tatum's points over 28.5 is 8 of 12, and Boston's record is 9-3 to match his 12 games.
- **Every game and every listed player works**, each with its own data. In the prototype only Knicks at Celtics and Jayson Tatum did.
- **Odds can be saved from anywhere**: the games board, the matchup's odds, a player's markets and the leaders board.
- **Phone layout.** A bottom tab bar, the slip and Stand Outs as sheets that rise from the bottom, names that wrap, sideways-scrolling rows that fade at their edge, a chart that fits ten games, and leader rows that stack.
- **Keyboard and screen-reader support.** Focus rings, labelled controls, and loading, empty and not-found states.

Deliberately different:

- The slip starts empty and does not open by itself when a pick is added.
- Market tabs appear only for markets the player has posted.
- Studio's pages read 2026-27. A player's 2025-26 and 2024-25 games show on his chart. A matchup sample can still show 2025-26. Neither year is its own slate. 2024-25 has box scores, advanced stats and shot zones, and no props, lineups or live odds.
- Every page sits at the left of one page area, with a Stand Outs panel on the right, which the prototype did not have. The slip opens in that panel instead of in a dock of its own.
- The player chart opens on the last 10 games under one sentence about them, with no overlay; one can be added at a time.

## How to

### Add a page

1. Add a function to `src/lib/routes.ts` that builds its URL.
2. If it needs new data, add the type to `src/data/types.ts` and an `async` function to `src/data/repository.ts`.
3. Create the route file under `src/app/[league]/(studio)/studio/…/page.tsx`. Copy the shape of `src/app/[league]/(studio)/studio/leaders/page.tsx`: an `async` page that awaits `params`, loads its data and hands it to the screen.
4. Build the screen in a new folder under `src/features/studio/`, starting with `StudioPageHeader`, so it fills the page area like every other page.
5. Give it stand-outs (next recipe). Without them the side panel says "Nothing stands out here".
6. If it belongs in the navigation, add it to `src/features/studio/shell/studioNavItems.ts`. The rail and the phone tab bar read the same list.

### Add stand-outs to a page

1. Write the calculation in `src/lib/research/standOuts/<page>.ts`: a pure function that takes the data the page already loads and returns `StandOut[]` (`standOut.ts`). Sort each kind of finding strongest first and pass the kinds to `pickStandOuts`, which takes turns between them and stops at eight positives and eight concerns (`STAND_OUT_LIMIT`). Write the text with `standOuts/wording.ts`, so it names its market and sample the way every other finding does, and reuse a shared builder (`gameLines.ts`, `props.ts`, `lineups.ts`, `splits.ts`) when another page already shows the same thing. Reuse the shared thresholds (`hitRateTone`, `formSwing`, `isSoftMatchup`, `isTopGrade`) so the panel agrees with the page. Add a test next to it, and add the page's lists to `studioLists.test.ts`.
2. Add a `…StandOuts` component to the page's feature folder that renders `StandOutList`. Do not key the list by a filter. It keeps the rows that are still there, fades in a new one, and **Show more** stays as it was. Key it by the subject only when a different one should arrive from the start, such as the player. If the page has URL state, compute one list per value on the server and let `StudioStandOuts` pick by the URL (see `(studio)/@standouts/studio/matchup/page.tsx` and `standOuts/studio/viewKeys.ts`). Only Leaders computes in the browser, because its filters combine too many ways to list them all. If a target can be hidden (a closed tab, a collapsed list), the page listens with `useLocateStandOut`, shows it and calls `preventDefault`, so the light waits for it.
3. Add `src/app/[league]/(studio)/@standouts/<same path as the page>/page.tsx`. Copy `(studio)/@standouts/studio/leaders/page.tsx`: an `async` component that awaits `params`, calls the repository and hands the data to the feature's component. When the data is missing it renders an empty `StandOutList`; the page itself shows "not found".

Each calculation takes a `links: ResearchLinks` (`lib/routes.ts`) for the arrow on its rows: pass `studioLinks(league, date)`.

A stand-out is a finding with its numbers, never a typed-in sentence. It carries one figure (the number or short word the row leads with, such as "82%" or "OUT") and `targets`: the keys, from `standOuts/targets.ts`, of what it points at on the page, most specific first. Mark the element that shows each thing with `flashKey`, so selecting the stand-out can light it up. "Good" favours the Over or is a team strength. "Bad" works against the Over, is a team weakness or an unavailable player. Anything in between is left out, and a rate with too few games behind it is not called out.

### Show a price

1. Build the slip leg with a builder from `features/slip/legs.ts`, so the same pick has the same id on every page and shows as saved everywhere.
2. Draw it with `OddsButton` (`features/studio/shared/`), which is `PriceButton` underneath and gives the saved fill (`bg-saved`) and its check. Pass `check="corner"` where the cell is too narrow for an inline check.
3. Where a price shows its book, put the book's `BookBadge` next to it inside the button, never its code as text. Studio shows a book only in the Players column (`books: false` in `STUDIO_PRICE_LOOK`).
4. Pass `best` only from the data (`isBest` on game markets and line offers). The UI never decides which price is best.
5. Anything that is not a price, such as a link into the matchup, uses `ResearchMatchupLink` or another quiet text action, so it never looks like one.

### Add URL state to a page

1. Add the parameter to the screen's hook in `features/studio/studioParams.ts`, as a nuqs parser with its default (`useQueryState` or `useQueryStates`), so a default stays out of the URL.
2. Put the default next to the page's other defaults in `src/lib/routes.ts` (such as `STUDIO_MATCHUP_DEFAULTS`), so links built there leave it out too.
3. If the Stand Outs depend on it, file one list per value under a view key (`standOuts/studio/viewKeys.ts`), as Matchup does.

### Add a stat

1. Add the code to `StatId` in `src/data/types.ts`.
2. Add it to `STAT_IDS` and `FAMILIES` in `src/lib/research/stats.ts`, with its group, search words and the box score fields it reads. Set `oneSided` for a Yes-only market, `lowerIsBetter` when more is worse, and `book` when one operator's line counts. A new field goes at the end of `EXTRA_PARTS` and is filled in `realResearch.ts`.
3. Add it at the end of `DEFENSE_STATS` in `statDefense.ts`.
4. Map its prop in `PROP_STATS` (`realGoatFeeds.ts`) or in `nbaOddsProps.ts`. Without one it is charted on a custom line.
5. Raise `PUBLISH_BUILD`. Menus, search, the board and `stat_definition` follow.

### Add a league

The first URL segment is the league, and every repository function takes it. To add one:

1. Add its id to `LeagueId` in `src/data/types.ts`.
2. Add fixtures under `src/data/fixtures/<league>/` and a repository function that reads them.
3. Add the league to `generateStaticParams` in `src/app/[league]/layout.tsx`.
4. Move what is specific to basketball behind the league: the stat list (`lib/research/stats.ts`), positions, and the half-court in `components/research/players/SpatialCourt.tsx`. In the full product this is the `sports-config` package from the tech plan.
5. Return it from `getLeagues` in `src/data/repository.ts`. Studio's league menu on phones (`features/studio/shell/StudioLeagueMenu.tsx`) lists it from there and switches with `switchLeagueHref`. The sports row (`StudioSports.tsx`) is a separate list: a sport is drawn there before it is a league, and it becomes the filled chip when its id is the league on screen. NBA and CBB open that league. The other chips do not navigate until that sport is a real league.

### Connect the real backend

The NBA pages already read Supabase when the keys are set. `src/data/repository.ts` stays the only door, and the function signatures stay the same.

1. Put `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_PASSWORD` in the repo-root `.env`.
2. Apply `supabase/migrations/` with `node --experimental-strip-types scripts/apply-supabase.mts` from the repo root.
3. Seed with `node --experimental-strip-types scripts/seed-supabase.mts` from the repo root.
4. Leave `scripts/keep-current.mts` running so scores, lines, props and injuries keep writing. After a night is final it also fetches that night's pace, usage, defensive rating, shot zones and tracking, and keeps the playoff flag on the schedule. It publishes the changed small files to `nba-read/studio/`, with the manifest last, and copies changed rows into the tables separately, so a slow table never holds up a page.
5. College mockups still read `src/data/fixtures/cbb/`. The live college save is filled on Railway and published to `cbb-read`, including the small Studio files. Headshots still use `src/components/media/imageUrls.ts`.

`docs/DATABASE.md` lists which tables each repository function reads.

## Next.js rules this project follows

This project uses Next.js 16 with Cache Components and partial prefetching switched on (`next.config.ts`). A few things differ from older Next.js versions:

- **`params` is a promise.** Pages and layouts are plain functions that pass `params` to an `async` child inside `<Suspense>`. Awaiting it at the top of the page would block the shared, prefetched shell.
- **Every dynamic segment has `generateStaticParams`**, so each league's pages are built ahead of time.
- **The side panel's content is a parallel route.** `(studio)/@standouts/` mirrors the group's page URLs, and the group's layout receives it as the `standouts` prop next to `children`. Each page URL needs a matching file there. `@standouts/default.tsx` covers any URL that has none; without it a full page load of that URL would be a 404. The slot stays in the tree even while the panel is closed (Studio renders it in a hidden element), otherwise the dev overlay reports the segment as dropped from rendering. `(studio)/@rail/` is the side card's resting list, the top performers on Players and the standings on Matchup; Matchup still opens on Stand Outs, and its `default.tsx` is empty, so every other page leaves that layer out.
- **Functions cannot be passed from a server component to a client component.** This is why each URL-state container has a client `…Fallback` instead of receiving callbacks from the page.
- **No `Math.random()` or `Date.now()` in a component.** The Eastern day is read in `getRealSlateDates` and passed down as data. It is cached for a minute, so a tab link can prefetch the next page. A night is called Tonight only when that day has games. When it does not, Studio opens on the next night that does and labels it with the weekday.
- **Redirects live in `next.config.ts`**, not in page files.
- **Anything saved in the browser** (the slip, the last matchup view) is read through `useSlip()` or after `useHydrated()` is true, so the first render matches the server.

`AGENTS.md` points coding assistants at the Next.js documentation bundled in `node_modules/next/dist/docs/`.

## Tests

Unit tests sit next to the code they test (`*.test.ts`) and cover the research maths and the saved schedule:

- `src/lib/research/research.test.ts`, `hitRate.test.ts`, `logHeadline.test.ts`: stats and their names in a sentence, hit rates, samples, and the sentence over a player's chart
- `src/lib/research/stats.test.ts`, `chartMarket.test.ts`, `customLine.test.ts`, `propWording.test.ts`, `logColumns.test.ts`, `statDefense.test.ts`: every stat and its missing values, the charted market, the custom line, wording, log columns and per-stat defense ranks
- `src/lib/research/broadcast/extraBoard.test.ts`: the newer stats on the board, packed and unpacked, and rows from an older publisher
- `src/data/nbaStatFill.test.ts`, `nbaPropFill.test.ts`, `nbaOddsProps.test.ts`: filling history and rejecting quarters that disagree, backfilled props, Odds API matching, the credit budget and merging by provider
- `src/lib/research/leaders.test.ts`: a leader's record for each window
- `src/lib/research/standOuts/*.test.ts`: what each page calls good or bad, the limits, and that small samples and missing data are never called out; `studioLists.test.ts`: every list the side panel can show names its sample, stays off small samples, keeps its figure short and points at a spot
- `src/lib/research/availability.test.ts`: who counts as ruled out, who is named on the odds row, the order and words of an injury report, and who is in the G League
- `src/lib/research/broadcast/courtSpots.test.ts`: the starters on the court never overlap or leave it, at any width
- `src/lib/research/broadcast/broadcastProps.test.ts`: who Players opens on and his compare partner, worked out from the rotations alone, and which market it charts
- `src/lib/research/studio/*.test.ts`: the Studio screens' duel edges, scoring share, leaders, the radar, tip windows, the injury boost, the order of a player's props, and what each slate price shows (`slateCell.test.ts`: a missing line or price stays empty)
- `src/lib/research/broadcast/playersColumn.test.ts`: the Players column's games in tip order, the tip or score on each and in the open header, the view each address opens, narrowing, the stat in use, and the address each move writes
- `src/lib/research/propPrices.test.ts`: both prices, missing and zero prices, one-sided markets, the book, and rows without an under price
- `src/lib/research/propBooks.test.ts`: the order of books, and a prop only one book posts
- `src/data/bookPropsFile.test.ts`: every book's props saved by night, and kept once a game starts
- `src/data/sportsbookRows.test.ts`: a fixed table id for every book
- `src/lib/research/injuryMark.test.ts`: which statuses and games get an injury mark, its colour, how it reads and the order of marked players
- `src/data/fixtures/nba/realRoster.test.ts`: marked players join a game's roster on the report's club and open without games this season, packed rows get their marks, every marked player in the saved report is in his game's column, a scheduled game lists an active-roster teammate, a live or final does not import today's roster, a roster-only player gets a research file, and a missing roster file adds nobody
- `src/data/fixtures/nba/realRosters.test.ts`: a named player on a club is kept, and a row with no club is dropped
- `src/lib/research/broadcast/columnRoster.test.ts`: a game's players by club, who folds away without a line, their order and how many of them are marked in each colour
- `src/lib/search/*.test.ts`: folding and emphasis, typos and sound-alikes, what a query means, each kind of Players query and the ranking, the board's search, a search kept across players, and the night an off-night result opens on
- `src/data/fixtures/nba/searchAppearances.test.ts`: the search lists the same players as each night's roster, a rostered teammate with no lineup seat, prop or mark is on that scheduled night, every nickname is a saved player, and every club has its slang
- `src/lib/research/studio/nightGameLabel.test.ts`: a game's tip, score and spoken name
- `src/lib/research/broadcast/playerBoard.test.ts`: the board's last-10 rate, a short sample left out of the strip, a missing log left out of the sample, both prices through packing and in older rows, and over meaning strictly greater than the line
- `src/lib/research/broadcast/boardFilters.test.ts`, `boardSample.test.ts`, `boardProps.test.ts`: the board's filters in the address, each sample and the fallback for older rows, one row per prop, sorting and folding
- `src/data/playerNightView.test.ts`: the slim Players load keeps the named player's research, drops the rest of the night, and still covers the board
- `src/features/studio/players/playerNightStore.test.ts`: a filled night keeps the research already on the page, and a result for another date or a moved revision leaves the night unchanged
- `src/features/studio/players/visitedNights.test.ts`: a visited night hits for the same date and revision, misses another revision, clears, drops every other revision, and drops the oldest night once more than a few are held
- `src/features/studio/players/playersRefreshHold.test.ts`: a refresh holds the player already on screen, a date or player change does not, and a matching new revision swaps
- `src/features/studio/players/prefetchNights.test.ts`: a held night is skipped, the same night is loaded once, at most two slim prefetches run at once, a hover jumps idle work, a moved revision is ignored, and unique performer dates are walked in rank order
- `src/features/studio/shell/studioNavItems.test.ts`: which Studio item is active, and that Players opens the board with the date kept
- `src/lib/routes.test.ts`: switching league keeps the Studio page and the color and drops the game, player and date; the Studio matchup and players URLs leave defaults out and keep one parameter order, and a stand-out's game link opens the right section
- `src/lib/preview.test.ts`: which style a page belongs to, and where the Styles switch leads from each Studio page
- `src/lib/format.test.ts`: the date menu's "Tonight" and game counts
- `src/lib/activeSection.test.ts`: which section counts as in view, including the bottom of the page and an empty page
- `src/lib/headerCollapse.test.ts`: a page header's first row stays open near the top, folds after 12px down and opens after 12px up, ignores the bounce at the bottom, and treats its own resize as a new start
- `src/lib/navPending.test.ts`: which link taps open another page in this tab (not a new tab, a download, another site or a jump on the same page)
- `src/lib/map/zoom.test.ts`: a zoom keeps the spot under the fingers in place, stays between the whole map and six times, never pulls the map's edge onto the screen once it is larger, and keeps it centred along a side where it is smaller
- `src/lib/scrollMemory.test.ts`: positions are recalled by page, capped at 50 pages, never negative, and broken storage reads as empty
- `src/lib/appColors.test.ts`: the manifest's colours equal Original's in `globals.css`
- `src/lib/sheetDrag.test.ts`: a dragged sheet follows the finger down and gives only a little upward; letting go past 120px, past 30% of a short sheet, or on a flick closes it, and above its resting place it stays
- `src/features/slip/legs.test.ts`: the game behind a slip pick, and the slip's wording
- `src/lib/glossary.test.ts`: that every abbreviation, stat code and grade on screen has a meaning
- `src/lib/themeContrast.test.ts`: that Studio's text tokens are readable on its surfaces in both palettes
- `src/data/repository.test.ts`: the NBA and college leagues, college nights and Duke from the seed, that college does not read the NBA Players night files, and that every book's tile is readable
- `src/lib/research/studio/collegePlayers.test.ts`: a college roster from the saved box, a log that leaves a missed game out, window averages that leave a blank figure out, and the default game and player
- `src/features/studio/players/loadCollegePlayers.test.ts`: Jeremy Fears Jr. and his seed log from Michigan State's packed box, a night with no props, and chart research when he has a seed line
- `src/data/cbbProps.test.ts`: event-to-game match, book pick, unmatched name dropped, and freeze after tip
- `src/data/cbbKeep.test.ts`: college quiet from the college slate, the coming-week horizon, a started game keeping its last line, an open game keeping a line this round did not price, a final with no box, and the odds rota
- `src/data/cbbPull.test.ts`: a refresh keeps one row per game and adds a newly posted game on a coming night
- `src/data/fixtures/cbb/savedCbb.test.ts`: ESPN keeps a live score and leaves a scheduled 0-0 blank
- `src/lib/research/studio/collegeLeaders.test.ts`: seed Leaders ranks Fears, and a short sample or a missing line stays off
- `src/lib/research/studio/collegePlayerResearch.test.ts`: a blank box figure stays out of that stat's hit rate
- `src/lib/research/studio/collegeLineups.test.ts` and `src/lib/research/studio/collegeMatchup.test.ts`: pairing, sample figures, blanks never 0, rank order, allowed better lower, under three games, and H2H with no rank

The phone tests (`e2e/phone/`, Playwright) load every Studio and map case at 360px (Chromium), 390 and 430px (WebKit), run the page check on each in phone mode and compare what it finds with `e2e/phone/known-issues.json`. A problem not on that list fails, and so does one on the list that has gone, until its entry is removed: the list only shrinks. `npm run test:phone` builds the site from the saved JSON (`PHONE_SAVED_FILES`) and serves it on port 3220, or reuses a server already there. That server reads the pack the build wrote from those files. A reused server must have been started the same way (`PHONE_SAVED_FILES=1 npx next start -p 3220`), or it will still talk to Supabase. The Playwright run is capped at five minutes. `npm run test:phone:record` rewrites the list and the screenshots in `docs/phone-baseline/`; after a fix, its diff should only remove entries. The rules are in `docs/PHONE.md`. `e2e/phone/homeBar.spec.ts` checks that the tab bar and the sheets clear an iPhone's home indicator: Playwright cannot give a page one, so it sets `--safe-bottom` on `<html>` to 34px, which `pb-safe` reads before `env(safe-area-inset-bottom)`. `e2e/phone/header.spec.ts` checks the page header: the crumb row is 44px on every page, on Matchup the night's games sit above that row and both fold after a scroll down so only the tabs sit under the top bar and come back on a scroll up, the tab row follows the chosen section, and Players shows its date crumb whole. `e2e/phone/sheet.spec.ts` checks Studio's bottom sheet: one handle and one title row with a 44px close that overlaps nothing, Stand Outs named once, a long drag on the handle closing it and handing focus back, a short one springing back, Escape, and (at 360px, through Chromium's touch events) a pull on the body closing it. `e2e/phone/native.spec.ts` checks the app feel: with page loads held back, a tapped tab is current at once and the loading line shows; Back and a return to a tab keep the scroll position, and tapping the open tab scrolls to the top; a search field asks for a Search key and the tab bar steps aside while it has focus; the × plays the sheet's slide-out; the browser bar matches the top bar in Original and Harbor; the manifest is standalone and its icons are PNGs; and a tap shows no grey flash. These tests are not part of `npm run check`, because they need a build and installed browsers. `npm run verify` runs them when a change can affect what a page draws or how it lays out.

The page check (`scripts/page-check.js`) can also be run by hand at the wider widths, and `scripts/bundle-sizes.mjs` measures a production build; see "Checking a page".

## Not in this project yet

- Database, API, sign-in, payments and live data feeds
- A service worker (the offline part of the PWA; the manifest and icons are built)
- Leagues other than the NBA and college basketball. The top bar already shows NFL, NHL, Soccer, CFB, MLB and WNBA beside them; those marks do not open a page
- An official logo. `PlaceholderMark` (Studio's phone top bar) and `src/app/icon.svg` (the favicon) stand in for it; `data-placeholder="logo"` marks the stand-ins in the page
- Licensed images: league marks, team logos, and headshots are off until written permission covers the use (`SHOW_LEAGUE_PICTURES` in `src/components/media/imageUrls.ts`). Team tiles show the abbreviation, headshots show initials, and each sport chip keeps its short name. Those pictures are **not licensed for a public launch**
