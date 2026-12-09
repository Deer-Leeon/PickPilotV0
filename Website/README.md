# PickPilot website

The PickPilot web app: NBA games, matchups, game lines, player prop research and a research slip. This is the single-file prototype (`pickpilot_nba_research_ui.html`) rebuilt as a real project, with every screen on its own route and every number computed from one set of data.

It runs entirely on mock data. There is no database, API, sign-in or payment yet. The planned database is described in [`docs/DATABASE.md`](docs/DATABASE.md).

## Run it

Requires Node 20.9 or newer (built and tested on Node 22). What a second computer still has to install, and how both devices share one copy, is in [`DEVICES.md`](../DEVICES.md).

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serves the production build |
| `npm run typecheck` | Generates route types, then runs TypeScript |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests (Vitest) |
| `npm run check` | Type check, lint and tests together. Run before every commit; a change to Studio or the map runs `verify` instead |
| `npm run verify` | `check`, then the phone tests on a fresh production build. The bar for done on any change to Studio or the map |
| `npm run test:phone` | Phone tests (Playwright) for Studio and the map, on a production build. Needs `npx playwright install chromium webkit` once per machine |
| `npm run test:phone:record` | Rewrites the phone tests' list of open problems and their screenshots |

The header shows the word PickPilot. On Studio, including the map, the top bar is one row that does not change from page to page: **Original** and **Harbor** share one pill, then **Studio** and **Broadcast** share the next, at the right edge. Studio stays on the Studio page you are on. Broadcast opens the full map (`/nba/studio/map`) in Studio's type and colors. Stand Outs and the slip switch on a bar across the top of the docked card, and the card is always one of them, except on the map, where that card is left off. Every tab past Games is open.

## What is in it

| Stack | Used for |
| --- | --- |
| Next.js 16 (App Router), React 19, TypeScript | Pages, routing, server rendering |
| Tailwind CSS 4 | Styling, with the design tokens in `src/app/globals.css` |
| nuqs | Page state in the URL (stat, sample, filters, tabs) |
| Zustand | The research slip, saved in the browser |
| Radix UI | The two-handle rank slider, the phone sheets and the term explainer popover |
| Vitest | Unit tests for the research maths and the mock data |
| Playwright | Phone tests for Studio and the map (`e2e/phone/`) |

Charts (hit-rate bars, trend line, radar, shot map) are hand-written SVG and HTML. There is no chart library.

## Pages

| URL | Screen | Prototype screen |
| --- | --- | --- |
| `/nba/games` | Tonight's games with spread, moneyline and total. Colors, grouped in the top bar ahead of Styles, switches every Classic page among Original, Harbor (`?palette=harbor`) and Stone (`?palette=stone`). Stand Outs and the slip sit at the right edge | 1 and 9 |
| `/nba/broadcast` | Broadcast **Games**: the night on a map in a band (or filling the page with `?view=map`), then the board of games under their tip time and network, with labelled Spread, Moneyline and Total columns. Colors, grouped in the top bar ahead of Styles, switches every Broadcast page among Original, Relay (`?palette=relay`) and Booth (`?palette=booth`): a black field with lighter cards, amber, steel, or copper. Stand Outs and the slip sit at the right edge | none |
| `/nba/broadcast/matchup` | Broadcast **Matchup**: a game header that stays on screen, over four sections: Odds, Lineups (the court between the starter strips), Injuries and Team comparison | none |
| `/nba/broadcast/players` | Broadcast **Players**: a compact roster beside one player's chart (market tabs, line, prices, sample, and the bars, with labelled overlays), then his shot zones, or his game log | none |
| `/nba/broadcast/leaders` | Broadcast **Leaders**: the top three and the ranked board for the slate, or (`?view=chart`) every featured prop's hit rate plotted against the log's distance from the line | none |
| `/nba/studio` | Studio **Games**: an odds board, one card per game with spread, moneyline and total in shared columns. Each price is the line over the odds. Colors switches Original and Harbor. Leaving the palette off keeps Original | none |
| `/nba/studio/map` | **Broadcast**: the night on a map. A thin, scrollable list of the games sits on the left, each with its odds and **Research matchup**. Clicking a row, a city, or a flight chooses that game; its card stays at the bottom center of the map. On a phone the list is the page, and **List | Map** under the header switches to the map (`?view=map`), with the chosen game's card under it. Research matchup opens Studio Matchup. The page does not scroll as a whole. Original and Harbor are Studio's | none |
| `/nba/studio/matchup` | Studio **Matchup**, reached from a game: a game header that stays on screen, then Odds, Lineups and Injuries down one page | none |
| `/nba/studio/players` | Studio **Players**: the Broadcast Players arrangement in Studio's type and colors. A roster column (a "Change player" sheet below a 48rem page) beside one player's chart, then Shot zones or the game log | none |
| `/nba/studio/leaders` | Studio **Leaders**: the slate's props ranked by hit rate. One grid lines up the player, the hit rate (green from 80%, amber from 60%, red below), the grade and the price, with no book mark. The whole player column opens his page | none |
| `/nba/games/[gameId]/odds` | **Odds**: spread, total, first half and quarter, moneyline | 4 |
| `/nba/games/[gameId]/lineups` | **Lineups**: the starting lineups, then both rotations with props and grades (starters, or the full rotation) | 2 and 3 |
| `/nba/games/[gameId]/injuries` | **Injuries**: the injury report | 4 |
| `/nba/games/[gameId]/comparison` | **Team comparison**: the team ranks radar beside the offense against defense bars | 2 |
| `/nba/players` | Every player on the slate (new: the prototype had no index) | none |
| `/nba/players/[playerId]` | Player prop research | 5, 6 and 7 |
| `/nba/leaders` | Leaders | 8 |

An unknown game or player shows "Not on the slate" inside Classic's frame (`(app)/not-found.tsx`), with a button back to tonight's games. An unknown league or page (`/xyz/games`, `/nba/not-a-page`) shows the site's own not-found page (`app/not-found.tsx`), which has the same button.

**Redirects** (`next.config.ts`, all temporary, each keeping the query string):

- `/` and `/nba` go to `/nba/studio`. Classic's addresses (`/nba/games`, `/nba/players`, `/nba/leaders`, and a game's tabs) go to the matching Studio page. The Classic screens stay in the code and are not shown.
- `/nba/games/concepts/broadcast` goes to `/nba/broadcast`.
- A game URL without a tab, `/nba/games/[gameId]`, opens `/odds`.
- The game's old tabs go to the tab that now holds what they showed: `lines` to `odds`; `players` to `lineups?rotation=full`; `matchup` to `comparison` when it carries `?view` or `?dir` (it was showing the comparison), otherwise to `lineups`.
- Studio's old `/nba/studio/props` goes to `/nba/studio/players`.

The broadcast page is its own command center. It uses the same slate and does not restyle the original research screens. It fills the viewport with its own frame: a header, a rail (Games, Matchup and Players, then Leaders a step apart), a context bar on each page (the date tabs, the game and the player), a side panel with Stand Outs or the research slip, and a tab bar on phones. The tab bar keeps a 56px row and adds the home-bar inset under it, so the inset never shrinks the labels. The panel works as in the other designs: docked from 1280px, a sheet below that, and open or closed across designs. Pages lay out by their own width (`@5xl:`), not the screen's, so beside the docked panel they stack. The Games page is the board. One line above it names the night ("6 games · first tip 7:30 PM ET · 2 on national TV") and, when the chosen game has a trip, where the visitor came from ("NYK to BOS · 188 mi · same time zone"; miles and time zones only, since the fixtures have no team schedule). **Board | Map** on that line opens the full map (`?view=map`). The line stays put, so the switch does not move, and the map fills the page under it, with a small card for the chosen game (teams, tip time and network, the trip with a small drawing of the flight, and Research matchup). A flight runs from the visitor to the home floor. It stays quiet: the flights are dim and still, and the chosen one is lit. Pointing at or focusing a row lights its flight and sets it moving, and pointing at or focusing a flight lights its row; choosing a flight (click, Enter or Space) chooses its game and scrolls its row into view. Animation stops when the system asks for reduced motion. Switching back keeps the chosen game. The board groups the games under their tip time and network ("7:30 PM ET · TNT"). Each row has full team names, records and chips for players ruled out; Spread, Moneyline and Total columns that line up down the page under a sticky header with the Best legend; each price with its book tile; and a **Research matchup** link. A price saves to the slip and fills; it never leaves the page. Clicking or focusing a row makes it the chosen game (`?game`), and the arrow and number keys step through the games. The filters (All, National TV, Close ≤ 3.5) each say what they keep, and an empty filter says so. The page has no bottom card: its findings are in the panel.

The **Matchup** page (`features/broadcast/matchup/`) opens on the game header: both teams with logos, full names and records, the date, tip time and network, and the trip with its small flight drawing. Under it are the four section tabs (`GAME_SECTIONS`, labelled by `GAME_SECTION_LABELS`), kept in `?section=`; a new matchup opens on **Lineups**. From a medium page the header stays at the top while a section scrolls; on a phone the teams scroll away and only the section tabs stick. The up and down arrow and number keys still step through the night's games.
- **Odds**: spread, moneyline and total laid out as on the Games board (`shared/GameLinesTable.tsx`, the same table each board row draws), how each of those lines has gone, and the half and quarter lines, each with its record and a price with its book tile and Best tag.
- **Lineups**: the court between the two starter strips, side by side from `@5xl` and filling the screen; below that the court comes first and the strips follow. On a phone the duel and the matched starters sit under the court at full width, since the court itself is too small to hold them; from `@3xl` they cover the court. The **Starters / Full rotation** switch (`ROTATION_OPTIONS`) is `?rotation=`. A starter on the court or in a strip opens the duel, whose **Research** action opens Broadcast Players with that player (his featured prop is the one charted). The four season-rank notes sit in a row under the court. Each half, and the ring around each starter, glows in that team's colour. The tokens grow with the court in three steps (`lib/research/broadcast/courtSpots.ts`); its test checks that no name, chip or avatar overlaps another at the narrowest court each step is used on, including 1280px with the panel open.
- **Injuries**: both teams' reports, the players ruled out first, full names and each status in words (`INJURY_STATUS_LABELS`, `byAvailability` in `lib/research/availability.ts`).
- **Team comparison**: the rank ribbon, each team's hexagon (choosing one lays both over each other), and the offense-against-defense bars, between the hexagons from `@5xl`.

The section and rotation are remembered per game in the same memory Classic's game tabs use (`gameTabs`, written by `useRememberGameSection` in `hooks/useGameTabMemory.ts`), so every Broadcast link to a matchup (the Games rows and map card, the Players and Leaders context bars, a team row on Leaders) reopens the section the reader left it on (`features/broadcast/useBroadcastMatchupHref.ts`). The two designs share it: leaving a game on Injuries in Broadcast reopens Classic's Injuries tab for it, and the other way round. A Stand Out about a game's lines or injuries opens that section (`broadcastLinks`).

The **Players** page (`features/broadcast/players/`) puts one player's chart in front. The server loads the night's rotations and the research of two players only: the one in front and his compare partner (`resolveBroadcastPlayer` in `lib/research/broadcast/broadcastProps.ts`, which the Stand Outs slot shares). The roster is a 16rem column from a 48rem page (`@3xl`), with its own scroll. Below that, one row names the player in front and **Change player** opens the roster as a sheet (`components/ui/SheetPicker.tsx`, the same row Studio's picker uses). Names wrap instead of being cut. The detail column has the player header (full name, position, matchup and tip time), then the prop panel Studio uses (`components/research/prop/`, in Broadcast's price look from `shared/broadcastOdds.ts`): the market tabs, the line and grade, the Over and Under prices with their books, the sample and **All markets** (a drawer from 640px, a sheet from the bottom below that), then the sentence naming the player and the chart. It opens on the featured prop (or the best market when that is not posted, `broadcastMarket`) over the last 10, with no overlay; **Add to chart** turns on one overlay at a time. Under the chart the page opens on **Shot zones**, the half-court with the compare partner and the difference between them; the roster rows gain a "vs" button there. **Game log** shows the averages and the games in the sample. The PTS, REB, AST, 3PM and R+A switches on the court chart that market for the player already in front. Up and down arrows step through the roster.

The **Leaders** page (`features/broadcast/leaders/`) is titled "Leaders" as in the other designs, with the same line under it: ranked by hit rate over the sample, then by the games behind it. **Table** shows the filters (categories, search, **Best per player** and the **Sample** switch, L5, L10 or Season), the top three, and the ranked rows. The rows share one column template through `grid-cols-subgrid` (`BroadcastLeadersTable.tsx`, `BroadcastLeaderRow.tsx`): rank, player or team, matchup (from `@5xl`), prop line, last 5, hit rate, price and grade, with Hit rate, Grade and Last 5 explained in the header. Below a 48rem page (`@3xl`) a row stacks: name and grade, then prop line and price, then form and rate, and the page scrolls as one; from `@3xl` the rows scroll under the filters. Each price is the shared price button in Broadcast's look with its book tile (`LeaderPrice`). **Chart** is Edge Radar, with its **Grade A only** filter.

The prototype's "VIEW" dropdown is gone. What it switched between is now a URL, so every state can be linked, bookmarked and reached with the back button:

| URL parameter | Page | Values |
| --- | --- | --- |
| `?date=2026-11-13` | Games, Broadcast, Studio | A slate date. Tonight is left out, and a night with no games is left out |
| `?game=nyk-bos` | Studio matchup | The game in front. That date's first game is left out |
| `?window=l5` | Studio matchup | `h2h`, `l5`, `l10`, `l20`, `season` (omitted), `prior`: Lineups, and the form Stand Outs. Hidden on Court. L5 and L10 are this season; L20 reaches into last season; H2H is against tonight's opponent; `prior` is '25-'26 |
| `?players=l10` | Studio matchup | The same values: the Players section, on its own. This season is left out |
| `?share=h2h` | Studio matchup | The same values: Scoring share, on its own. This season is left out |
| `?team=l5` | Studio matchup | `l3`, `l5`, `season` (omitted): the sample for Team efficiency's ranks |
| `?stat=REB` | Studio matchup | `PTS` (omitted), `REB`, `AST`, `PRA`: the stat the duels and Stand Outs' form compare |
| `?rotation=full` | Studio matchup | Kept for old links. Lineups shows the starters; the bench is in Players |
| `?section=court` | Studio matchup | `odds` (omitted), `court`, `lineups`, `players`, `share`, `injuries`: the section in view. Follows the scroll, and the page opens on it. An old `comparison` value opens on Odds. An old `?lineup=court` opens Court |
| `?player=josh-hart` | Studio players | The player on the chart. The best grade on the slate is left out. Reloads the page |
| `?game=nyk-bos` | Studio players | The roster's game. The selected player's game is left out |
| `?compare=jaylen-brown` | Studio players | The second player on Shot zones. The positional opponent is left out. `none` clears the slot. Reloads the page |
| `?stat=REB` | Studio players | The market on the chart, one the player has posted. His featured prop is left out, and a player or date change clears it |
| `?window=season` | Studio players | `l5`, `l10` (omitted), `season`: the chart's sample and Stand Outs |
| `?trend=min` | Studio players | `oppDef`, `min`, `fga`, `usg`: the one overlay added to the chart. None is left out |
| `?tab=log` | Studio players | `zones` (omitted), `log`: the module under the chart. A player opens on his shot zones |
| `?cat=RA` | Studio players | `ALL` (omitted), `PTS`, `REB`, `AST`, `3PM`, `RA`: the roster's category |
| `?sort=grade` | Studio players | `slate` (omitted), `grade`, `hitRate` |
| `?q=hart` | Studio players | The roster search. An empty search is left out |
| `?date=2026-11-13` | Studio leaders | A slate date. Tonight is left out, and a night with no games is left out |
| `?game=nyk-bos` | Studio leaders | One game on that date. All games is left out |
| `?window=season` | Studio leaders | `l5`, `l10` (omitted), `season`: the board's sample and Stand Outs |
| `?market=PTS` | Studio leaders | `ALL` (omitted), `PTS`, `REB`, `AST`, `3PM`, `COMBO` |
| `?grade=A` | Studio leaders | Grade A only. Off is left out |
| `?date=2026-11-13` | Studio map | A slate date. Tonight is left out, and a night with no games is left out |
| `?game=nyk-bos` | Studio map | The game on the card. That date's first game is left out |
| `?view=map` | Studio map | `list` (omitted), `map`: which one a phone shows. Wider screens show both and ignore it |
| `?game=min-por` | Broadcast, Broadcast matchup | The matchup in front. Today's first game is left out |
| `?view=map` | Broadcast | `board` (omitted), `map`: the full map. Switching back keeps `?game` |
| `?section=odds` | Broadcast matchup | `odds`, `lineups` (omitted), `injuries`, `comparison`: the section in view. It carries over when the game changes |
| `?rotation=full` | Broadcast matchup | `starters` (omitted), `full`: the strips add the bench. It carries over when the game changes |
| `?game=nyk-bos` | Broadcast players | The roster's game. The selected player's game is left out. A link from a game (the context bar, the rail) names it, and without `?player` that game's best grade opens |
| `?player=josh-hart` | Broadcast players | The player on the chart. The best grade on the slate is left out. Reloads the page, since the server loads his research and works out his Stand Outs |
| `?compare=jaylen-brown` | Broadcast players | The second player on Shot zones. The positional opponent is left out. `none` clears the slot. Reloads the page, since the server loads his research |
| `?stat=REB` | Broadcast players | The market on the chart, one the player has posted. His featured prop is left out, and a player or date change clears it |
| `?window=season` | Broadcast players | `l5`, `l10` (omitted), `season`: the chart's sample, the game log and Stand Outs |
| `?trend=min` | Broadcast players | `oppDef`, `min`, `fga`, `usg`: the one overlay added to the chart. None is left out |
| `?tab=log` | Broadcast players | `zones` (omitted), `log`: the module under the chart. A player opens on his shot zones |
| `?view=court`, `?view=radar` | Broadcast players | Old links. The server redirects `court` to `?tab=zones` (an old `?stat` category becomes `?cat`) and `radar` to Leaders' `?view=chart`, keeping the date and game (`legacyPropsRedirect`) |
| `?date=2026-11-13` | Broadcast players | A slate date. Tonight is left out, and a night with no games is left out. Reloads the page |
| `?date=2026-11-13` | Broadcast leaders | A slate date. Tonight is left out, and a night with no games is left out. Reloads the page |
| `?cat=REB` | Broadcast leaders | `ALL` (omitted), `PTS`, `REB`, `AST`, `3PM`, `COMBO`, `TEAM` |
| `?game=nyk-bos` | Broadcast leaders | One game on that date. All games is left out |
| `?window=l10` | Broadcast leaders | `l5`, `l10`, `season` (omitted) |
| `?q=hart` | Broadcast leaders | The board search. An empty search is left out |
| `?unique=1` | Broadcast leaders | One edge per player. Off is left out. Team lines stay |
| `?view=chart` | Broadcast leaders | `table` (omitted), `chart`: Edge Radar. Reloads the page, since only the chart loads every player's log |
| `?q=hart` | Broadcast players | The roster search. An empty search is left out |
| `?cat=RA` | Broadcast players | `ALL` (omitted), `PTS`, `REB`, `AST`, `3PM`, `RA`: the roster's category |
| `?sort=grade` | Broadcast players | `slate` (omitted), `grade`, `hitRate` |
| `?window=l5` | Game Lineups, Team comparison | `l3`, `l5`, `season` (omitted) |
| `?rotation=full` | Game Lineups | `starters` (omitted), `full`: adds the bench rows to the rotation tables |
| `?dir=home` | Game Team comparison | `away` (omitted), `home`: whose offense the stat bars follow |
| `?stat=REB` | Player | `PTS`, `AST`, `REB`, `3PM`, `PA`, `PR`, `RA`, `PRA`, `DD`: the stat on the chart, the stat strip and Stand Outs. The player's featured prop is left out |
| `?sample=season` | Player | `l5`, `l10` (omitted), `season`: the chart's sample, the stat strip and Stand Outs |
| `?filters=dvp:18-30,min_34` | Player | Filter codes, with a rank window where the filter has one |
| `?trend=min` | Player | `oppDef`, `pnr`, `min`, `fga`: the one trend line added to the chart. None is on at first, and none is left out; an old `none` reads as off |
| `?tab=shots` | Player | `zones` (omitted), `shots`, `plays`, `similar`, `all`: the module under the chart |
| `?panel=filters` | Player | Opens the filter drawer |
| `?cat=REB` | Leaders | `ALL` (omitted), `PTS`, `REB`, `AST`, `3PM`, `COMBO`, `TEAM` |
| `?window=season` | Leaders | `l5`, `l10` (omitted), `season`: the board's sample and Stand Outs, as in Studio |

Default values are left out of the URL.

### Page layout

Every page sits in the same column: it starts at the left edge of the page area and is at most 80rem wide (`components/shell/PageColumn.tsx`). From 1280px the side panel's column is reserved under the top bar whether or not the panel is open, so the page keeps one width. The top bar runs the full width above that column. The page area's right padding is 2.5rem from 1024px and one card gap from 1280px (`PAGE_RIGHT_EDGE` in `PageColumn.tsx`).

Because the panel takes room from the page, the screen's width does not say how wide a page is: at 1280px the column is narrower than it is at 1100px. Anything that needs a certain width to fit (two tables side by side, a full name, an extra column) asks its container instead, with Tailwind container variants such as `@6xl:grid-cols-2`. `PageColumn` is a container, and so are the cards and modules that rearrange themselves: the starting lineups, the team comparison, the rotation tables, the shot zones and the player page's lower modules. In Classic the page column decides when Team comparison puts its radar beside the bars (`@3xl`), when the two rotation tables pair up (`@6xl`), when the game header's line summary sits between the teams rather than under them (`@3xl`, so the names keep room beside its book tiles), when the game lines cards pair up (`@[44rem]`, room for an offer's title beside its price and tile), when the injury cards pair up (`@[40rem]`), when a game card puts each team beside its prices (`@lg`), when game cards show full team names (`@xl`), and when the leaders rows go onto one line (`@3xl`) and gain the matchup column (`@5xl`). A players index card is a container of its own and puts its teams side by side from 36rem (`@xl`); the rotation table shows full names from a 32rem card (`@lg`). Screen breakpoints are left for phone against desktop.

#### The side panel

Classic, Studio and Broadcast share one side panel (`components/shell/CollapsiblePanel.tsx`), 20rem wide on every page. It holds either the page's Stand Outs or the research slip. From 1280px its column is reserved under the top bar even while it is closed, and opening it fades the card into that room instead of narrowing the page. The top bar itself runs the full width. Stand Outs is open on a first visit, from 1280px, and the **Stand Outs** and **Slip · N** buttons open, swap or close it (`components/shell/PanelButton.tsx`: in the header from 768px, in the phone tab bar below that). Pressing the lit button closes it, pressing the other swaps it, and the × in its title row closes it and hands focus back to the button. It stays as the user left it (`components/shell/panelStore.ts`, saved as `pickpilot.panel`, shared by the designs). A script in each design's layout reads that choice before the first paint (`components/shell/panelBoot.ts`, rendered by `PanelBootScript.tsx`); `data-panel` on `<html>` marks it open. Adding a pick never opens it; the count in the button pulses instead. Below 1280px the panel is a sheet and the page does not narrow.

From 1280px up it docks beside the page as a rounded card set apart by its shade and the space around it, never an edge. Below that it opens as a sheet, so the page never narrows on a laptop or phone. On a tablet the sheet slides in from the right; on a phone (below 640px, `hooks/useSheetSide.ts`) it rises from the bottom with rounded top corners, as tall as its content up to 85% of the screen, so a short slip stays short. Choosing a stand-out closes the sheet before the spot is lit, and so does following a link in it. Sheets load their code on first open (`components/ui/LazySheet.tsx`).

Every Classic and Studio sheet picks its side with `useSheetSide`, so on a phone all of them rise from the bottom: the slip, Stand Outs, the player page's filter drawer and its roster, and Studio's player picker. The filter drawer is the one with a fixed height (85% of the screen), so its list does not jump while filters are switched on. A sheet scrolls as one area: its title row stays put and only the list under it moves, however many picks the slip holds.

In Studio and on the map a phone sheet is one component, `components/ui/BottomSheet.tsx`. `StudioShell` sets `PhoneLookProvider look="studio"` (`components/ui/phoneLook.tsx`), and `Sheet` then draws its bottom side as a `BottomSheet`; Classic and the old Broadcast keep the plain sheet. The same look gives shared controls their phone sizes below 640px: `touchClass(look, "max-sm:…")` adds the classes only in Studio, so the segmented switches, Term buttons, **Research matchup**, the chart's overlay chips and the A against B buttons answer a 44px tap there while Classic, Broadcast and every wider screen keep their look. It has a grab handle, one title row (the title, or a `titleRow` in its place) with a 44px × close button, an optional `description` line, and a `size`: `fit` is as tall as its content up to 90% of the screen, `tall` always 90%. A drag down on the handle or the title row, or a pull down on the body while it is scrolled to its top, moves it with the finger; let go past 120px (or 30% of a short sheet), or with a flick, it slides away, otherwise it springs back (`hooks/useSheetDrag.ts`, with the rule in `lib/sheetDrag.ts`). Escape and the × close it too, sliding it back down, and focus goes back to what opened it. Stand Outs and the slip share one sheet whose title row is the **Stand Outs | Slip · N** switch, with the Stand Outs hint as its description (`sheetTitleRow`, `sheetDescription` and `sheetSize` on `CollapsiblePanel`); the map's slip sheet has the slip title alone. **Change player** opens a `tall` sheet with 44px chips and a 16px search field (`touch` on `PropRoster`), and below 640px the date, game and league menus (`ChoiceMenu`) open as a `fit` sheet with 48px rows instead of a popover.

Each design dresses the card (`cardClassName`) and writes its own title row: see "Classic's frame" and "Studio's frame and panel" below.

What it shows:

- **Stand Outs**: the **Positives** and **Concerns** about the page on screen, in every design (see "Stand Outs in both designs" below; Broadcast builds its lists with Studio's functions and links into its own pages with `broadcastLinks`). Each one leads with the single figure that makes it stand out, so it can be read at a glance. Selecting one lights that spot on the page, then the light fades; the arrow on a row opens the research behind it. The list follows the page's URL state, so it changes with the date, the stat window, the leaders category and sample and, on the player page, the stat, sample and filters. In the list, green and red appear only in the small marks (the group labels and the tile behind each row's figure). The `@standouts` slot stays mounted, hidden, while the slip is showing.
- **The research slip**: the saved picks, or the empty state.

#### Rows that scroll sideways

Every row that scrolls sideways fades on the side with more to see: the crumbs, the chart, the chart toggles and the breakdown views use `SideScroller`; the underlined tabs (`ButtonTabs`, `LinkTabs`) and the Matchup shortcuts (`SectionNav`) use the same `useScrollFades` hook (`components/ui/useScrollFades.ts`). A line of figures ("12.6 pts · 2.7 reb · 1.3 ast") wraps only between figures, never inside one (`components/ui/FigureLine.tsx`). Classic's player page does the same: its chart, stat strip, active filter chips and "Add to chart" chips (`OptionalChoice`, which Studio's chart overlays use too) are `SideScroller`s. The chart opens at its end and, with `holdEnd`, stays there when its box narrows; Studio's scrollers leave `holdEnd` off.

Classic's other sideways rows fade the same way: the game switcher and tabs in a game's header, the date tabs on Games, the lower modules' tabs on the player page and the rotation tables. A row whose first column is sticky (the rotation table's Player column) passes `fadeStart={false}` to `SideScroller`, so the name stays sharp and only the far edge fades. A row of tabs keeps the chosen one in view, clear of the fades, with `useKeepInRow` (also in `useScrollFades.ts`), which scrolls the row, never the page.

#### Stand Outs in both designs

Both designs call the groups **Positives** and **Concerns** (`components/ui/StandOutList.tsx`). Each page keeps up to eight of each (`STAND_OUT_LIMIT` in `standOuts/standOut.ts`) and shows three; **Show N more** opens the rest of that group and **Show fewer** closes it. Changing a filter does not play the list again. A finding that is still there stays where it is, and its words update in place. One the filter drops is gone, and one it adds fades in (`standOutRows.ts`). **Show N more** stays as it was. Every finding is tied to the game or the market on screen, and every percentage or grade names its market and sample: "Over 14.5 R+A · 8 of 10 last 10", "BOS 1st Half -2.5 · covered in 9 of 12 games this season". The words come from `standOuts/wording.ts` (`samplePhrase`, `sampleRecord`, `overRecord`).

Where both designs show the same thing, they build it with the same function, so it reads the same: the Games board (`slate.ts`, `slateStandOuts`; Broadcast's `broadcastSlateStandOuts` adds each game's featured props, named by game, and `priceCalls.ts`: a moneyline pricing the favourite at 75% or more is a concern, a spread of 2 points or less a positive), the line records (`gameLines.ts`), the featured props (`props.ts`), recent form (`formStandOuts` in `lineups.ts`), injuries (`injuries.ts`), the zones, shot and play types (`splits.ts`) Leaders (`leaders.ts`, `leaderStandOuts`), and a player's market (`playerMarket.ts`, `playerMarketStandOuts`, given what the page draws: Studio's `STUDIO_PLAYER_SHOWS` or Broadcast's `BROADCAST_PLAYER_SHOWS`). `parity.test.ts` checks that Classic Lineups and Studio Matchup, and a Classic player and Studio Players, word their shared findings identically for every sample. `broadcastLists.test.ts` builds every list Broadcast's panel can show and checks that each record names its sample, has at least five games behind it, carries one short figure and points at a spot.

The three designs use the same words for the same things: **Games**, **Players**, **Leaders**; **Research matchup** and **Research player**; **Sample** (L5, L10, Season, each with its definition); **Hit rate**; **Over** and **Under**; **Best**; the section names in `GAME_SECTION_LABELS`. An action that opens a player's research is read out as "Research" and his name.

Studio's pages:

- **Games**: the line records and players ruled out that the board shows, each naming its game ("CLE @ PHI"). Selecting one lights the price or the injury chip.
- **Matchup**: the game's line records (main and period lines), the featured props (hit rate, or the grade when the two disagree), the duels' form on the chosen stat and sample, and injuries with the boost they give. The slot builds one list per sample and stat. A bench player's finding lights him in Players.
- **Players**: for the market and sample on the chart: the hit rate, the grade, tonight's defense against his position, the zones the defense is good or bad at, recent form, a teammate who is out, and a back-to-back. A zone finding opens Shot zones. A finding about tonight lights the player header.
- **Leaders**: props that also hit in all of their last five, and props whose window rate hides a slide of three misses or more. The panel works from the same rows the board shows, so the date, game, market, sample and Grade A choice change it too (`leaders/StudioLeadersStandOuts.tsx`). Only the search box is left out.

Broadcast's pages use the same functions, and each list names only what its page draws:

- **Games**: the line records, players ruled out and who gains, each game's prices (a lopsided favourite, a near coin flip) and its featured props, all named by game (`broadcastSlateStandOuts`). On the full map a finding switches back to the board first.
- **Matchup**: Studio Matchup's list for the game on screen. A finding opens the section that holds its spot (`matchupSectionForTarget` in `lib/research/broadcast/matchupTargets.ts`): a price opens Odds, an injury Injuries, a player Lineups, and a bench player the full rotation. Strip rows, court tokens and each strip's team name are marked.
- **Players**: the market and sample on the chart, as on Studio Players but with the zones only (Broadcast draws no shot or play types and no similar players). A zone finding opens **Shot zones**. A finding about tonight lights the player header.
- **Leaders**: the board's findings, worked out from its rows. On **Chart** a finding switches back to **Table**.

Classic's pages are listed with each page below.

#### Best line and books

Studio's Games page is an odds board. Original and Harbor in the top bar switch the whole page, including the header, rail and Stand Outs, between those two colors. Original is the near-black field with cool text, and a chosen control is white. Harbor shifts that ladder blue, and a chosen control takes the steel accent. The same choice covers Matchup, Players, Leaders, the map, the rail, Stand Outs and any sheet. One sticky header carries the Spread, Moneyline and Total labels, and every game card uses the same column template (`StudioSlateGrid.tsx`): the three price columns have a fixed width, so they line up down the whole slate. Below a 768px card the slate stacks, each team over its three prices. A team's name has its line to itself, with the record and anyone ruled out under it, so a long name never makes one game taller than the rest. The Matchup page's Odds card uses the same grid. Its title sits above the card, and Spread, Moneyline and Total label the price columns. Each price sits in its own darker well, so the six boxes read apart from the card.

- A Studio price is the line over the odds (`o224.5` over `-110`, or just the moneyline), centered in one tile (`SlateOddsCell` with `plain`). It does not show the book or a Best tag.
- A price saves to the slip. Clicking anywhere else on the card opens the matchup, and so does the **Research matchup** pill on the card's top line: words in the action colour with no fill at rest, so it never looks like a price.

Classic and Broadcast still show each price with its sportsbook tile (`components/media/BookBadge.tsx`) and, when the data marks it, a green **Best** tag. The books come from `getSportsbooks`. The UI never decides which price is best.

## Classic

Classic follows Studio's behaviour, wording and structure and keeps its own look. The pages, the game's tabs and their order, the side panel, the Stand Outs and their words, the price parts, the URL rules and the navigation all work as Studio's do, mostly from the same code. What stays Classic's is how it looks: its colours and type (`.theme-classic`), mono figures, dense tables, the player spotlight, the team ranks radar and the offense against defense bars. When a change makes the two differ, Studio's behaviour is the reference and Classic's look is kept.

Classic's labels are sentence case, as Studio's are ("Prop line", "Starting lineups", "Shot zones (half-court)"); team abbreviations, stat codes and grades stay as they are. Sample switches share their labels (`SAMPLE_LABELS` and `sampleOptions` in `lib/research/sample.ts`), and so do the chart's trend lines (`TREND_LABELS` in `lib/research/chart.ts`).

### Classic's frame

Classic's frame never scrolls, in the same way as Studio's (below): `(app)/layout.tsx` wraps it in `ThemeScope theme="classic"` with `relative h-dvh overflow-clip`, and `AppShell` is `relative … overflow-clip` too.

Its side panel card (`components/shell/SidePanel.tsx`) starts level with the page's first card, sits one card gap from the page and fills the height between the same gap above and below. Its outer margin matches the page's left margin from 1536px up and is one card gap on laptops, so the page keeps its room. It has the panel shade the sheets use, lit faintly from the top, and what it holds sits on it as neutral raised tiles. The slip in it is `SlipBody` from `features/slip/SlipPanel.tsx`.

The widths at 1280px: the rail is 64px, so the page area is 1216px with the panel closed and 876px with it open; the column inside is 1136px and 816px. Check a Classic change at 1280px with the panel open, where the column is narrowest (narrower than at 1024px, where it is 880px).

### Classic's navigation

Classic is navigated the way Studio is. **Games** and **Players** are the main items in the rail (`NavRail.tsx`), and **Leaders** is a smaller, quieter one below them. A game's pages count as Games, so Games stays lit there. Players opens the player last researched, in either design, when Classic has a page for them and they play on the night in view: the date on Games, the game's date on a game or player page, where they must also be in that game. Otherwise it opens the players index. The list and that rule are in `components/shell/navItems.ts` (`useClassicNavItems`, with the night check in `recentPlayer.ts`, shared with Studio). The player page saves the player (`lastPlayer` in `recentStore`, saved as `pickpilot.recent`).

The top bar (`TopBar.tsx`) has the wordmark, the league chip, the breadcrumb from 1280px, and on the right the same cluster every style uses (`HeaderCluster.tsx`): **Stand Outs** and **Slip · N** from 768px, then the Styles pills. The pills are **Studio** and **Broadcast**. Studio stays on the Studio page already open (Games, the matchup and its section, the player and stat, or Leaders). Broadcast always opens the full map. The word "Styles" hides below 640px. Below 768px those two buttons move to the phone tab bar (`BottomNav.tsx`): Games, Players, Leaders, Stand Outs and Slip · N. It reads the rail's list, so Players opens the same player, and Leaders is the quieter tab there too (a smaller icon, a lighter label). The current page and the open sheet are shown with a raised fill, never an outline. The map keeps that same Studio top bar. It leaves the rail, the phone tab bar, and the docked card off, so the map is the whole window under the header.

The breadcrumb reads date › game › player, like Studio's context bar, separated by `›`. Each step with a choice is a menu (`ChoiceMenu`); a step with only one place to go is a link or plain text. The steps are worked out by the pure `crumbsFor` in `components/shell/crumbs.ts` from the `NavIndex` (the nights, the games with their tip times, the players with their team):

- **Games board**: the night (a menu of nights that opens the board on one) and its count of matchups.
- **A game's tab**: the night, then a menu of that night's games with their tip times. Picking one keeps the tab; the tab itself is not a crumb.
- **A player**: the night, the game as a link to its remembered tab, then a menu of both rosters of that game.
- **Players index**: tonight, then "Player props". **Leaders**: "Leaders".

A menu marks its current choice with a check in `text-menu-check`: Classic's foreground colour, Studio's amber.

### Classic's Games board

Each card has the tip time and network on its top line with **Research matchup** on the right, and each team has two lines: the name, then the record with the first player ruled out ("M. Robinson out") and "+N out" for the rest (`outSummary` in `lib/research/availability.ts`). Each team's spread, moneyline and total sit in three columns under one header row, with the book's tile on every price and the **Best** tag where the data marks one. From a 32rem board the team and its prices share a row; below that the prices go under the team. Every card is the same height. The board's Stand Outs are Studio's (`slateStandOuts`).

### Classic's game page

A game has four tabs, each its own page: **Odds**, **Lineups**, **Injuries** and **Team comparison** (`GAME_SECTIONS` and `GAME_SECTION_LABELS` in `lib/routes.ts`). A game URL without a tab opens Odds. **Research matchup** opens Lineups.

- **Lineups** (`LineupsSection.tsx`): a toolbar with the **Starters / Full rotation** switch (`ROTATION_OPTIONS`) and the sample, then the starting lineups card, then both rotation tables, side by side from a 72rem column (`@6xl`). Starters shows the starters' rows; Full rotation adds the bench under its divider. The lineup card's header carries the spotlight shortcut, "{player} prop research →", to the player the research path starts with. A starter, or any rotation row, opens the player page with that player's featured stat already charted (`researchHref.ts`). A player ruled out shows as a chip on the card.
- **Team comparison** (`ComparisonSection.tsx`): the sample in a toolbar, then the **Team ranks** radar (`ComparisonRadarCard.tsx`) beside the **Offense vs defense** bars (`ComparisonBarsCard.tsx`) from a 48rem column (`@3xl`); below that the bars go under the radar. The bars' offense switch is `?dir`.
- **Odds** and **Injuries** are as before.
- **Coming back keeps your choices.** The tab and its query are remembered per game (`gameTabs` in `recentStore`, the last 24 games, shared with Broadcast Matchup): `RememberGameTab` in the game layout records them (`hooks/useGameTabMemory.ts`), and every **Research matchup** link to that game, on a Games card, in the player header and in the breadcrumb, reopens it there (`hooks/useGameHref.ts`, `components/research/RememberedMatchupLink.tsx`). A game not opened before opens on Lineups. The remembered tab is added only after hydration, so the server and the first paint agree.

Each tab has its own Stand Outs (`GameStandOuts.tsx`):

- **Odds** (`standOuts/lines.ts`): the game's line records in Studio's words (`lineRecordStandOuts`), and the offers carrying the best line where the record says nothing. **Injuries** (`standOuts/injuries.ts`): who is out or doubtful, who is expected back, and who gains from an absence.
- **Lineups** (`standOuts/lineups.ts`): recent form, hit rates and grades across both rotations, and players ruled out. A bench player's finding switches to Full rotation first, so there is a row to light; an out player lights his chip on the lineup card.
- **Team comparison** (`standOuts/comparison.ts`): the biggest offense against defense mismatches and the standout team ranks, each naming its sample. A mismatch on the other team's offense flips `?dir` first.

### Classic's player page

The player page has its own layout instead of `PageColumn`: the roster on the left (`RosterSidebar.tsx`, both teams' starters and bench, from 1024px; a **Roster** sheet below that), a header band pinned at the top (`PlayerHeaderBand.tsx`: `PlayerHeader` with the line, grade and **Filters**, the stat strip and the stat tabs), and the modules scrolling under it. Its widths and edges are in `features/player-research/playerLayout.ts`, a plain module, so its loading state (`PlayerResearchSkeleton.tsx`) draws the same frame and nothing moves when the page arrives. It is sized to end at the same right edge as the other pages. Its header band stops one gap short of the panel's column from 1280px, with its free corner rounded, whether or not the card is open.

- **The header** has **Research matchup** beside Filters once the header is 42rem wide (a container query, so it follows the side panel, not the screen). Narrower than that, from 640px, a shorter **Matchup →** ends the name line, wrapping under the name when it is long; on a phone it ends the prop line. The research path runs Games → Lineups → a player → back to the same tab. Stat tabs appear only for stats with a posted prop, and the stat strip shows a difference from the season average only when a sample or filter narrows the games.
- **The chart** (`chart/HitRateChart.tsx`) opens on the last 10 games with no trend line (`PLAYER_DEFAULTS` in `playerParams.ts`), under one sentence about them from `logHeadline`, the one Studio uses: "8 of 10 games over 14.5 rebounds + assists · last 10 · average 15.4", or "No matching games" when nothing qualifies. **Sample** switches L5, L10 and Season and drives the chart, the stat strip and Stand Outs. **Add to chart** adds one trend line at a time (Opponent defense, Pick-and-roll defense, Minutes or Shot attempts); pressing the lit one removes it. The chart's columns are sized by the chart card's width, not the screen's (`chart/HitRatePlot.tsx`: 2.75rem below `@lg`, room to tap a bar, and `MIN_COLUMN_REM`, 2.25rem, from there). A sample that does not fit scrolls sideways and opens on the newest games and tonight, and it stays at that end while the drawer or the side panel opens beside it.
- **The filter drawer** (`FilterDrawer.tsx`, `?panel=filters`) opens on the left, in the roster's place, so the stand-outs stay in view while filters are switched on; it narrows the chart. Below 1024px it is a sheet. The filters on show as chips above the chart (`ActiveFilterBar.tsx`), and the chart, the stat strip and Stand Outs follow them.
- **The lower tabs** under the chart (`lowerTabs.ts`, `?tab`) show the shot zones, shot types, play types and similar players, one at a time or all four together. The zones, shot types and play types each switch between the last 5 games and the season (`ScopeToggle.tsx`, `useProfileScope`).
- **The spotlight** (`PlayerSpotlight.tsx`) starts the Stand Outs list: the team's glow opens, the headshot cut-out rises into it and the name follows, about a second and a half in all. It plays when a player is opened, not when the stat, sample or filters change, and then rests as a banner. With reduced motion switched on it appears finished.
- **Stand Outs** (`lib/research/standOuts/player.ts`) use Studio Players' words: "Prop hit rate", the record "Over 28.5 PTS · 8 of 12 this season" with " · 2 filters" when filters narrow it, "#27" for the matchup, and "Similar forwards". They also call out the zones, shot types and play types he leans on against a soft or tough defense: at least 15% of his shots or plays this season, two of each tone at most. Those come from `standOuts/splits.ts`, which Studio's Players uses too, and carry Classic's row names (`lib/research/splitLabels.ts`). Choosing one opens its tab under the chart (`lowerTabForTarget` in `lowerTabs.ts`, through `usePlayerReveal`), turns that module to Season, the sample it quotes (`useProfileScope`), and lights the row. An opponent rank that such a row shows is not repeated as a matchup filter; the other ranks open the filter drawer and light the filter.

### Classic Leaders and the players index

**Leaders** (`features/leaders/`) ranks tonight's props by hit rate over the sample, then by the games behind it: `selectLeaders(rankLeaders(rows, window), filter)`, the same call Broadcast makes, with the 12-row limit and two rows per name at most. The header has the **Sample** switch (L5, L10, Season, `?window`) and the category filter (`CategoryFilter.tsx`, a `SideScroller`, `?cat`). The board is one grid (`LeadersTable.tsx`) whose header and rows (`LeaderRow.tsx`, with `leaderParts.tsx`) share its columns through `grid-cols-subgrid`: rank, player or team, matchup (from a 64rem column, `@5xl`), prop line, the last 5 or last 10 results (following the sample), the hit rate with its bar, price and grade. Below a 48rem column (`@3xl`) a row stacks inside the same columns: name and grade, then prop line and price, then form and rate. A phone has no inner scroll area; the page scrolls as one. Stand Outs (`LeadersStandOuts.tsx`) are one list per category and sample, built on the server with `leaderStandOuts`; `CategoryStandOuts.tsx` picks one from the URL.

**The players index** (`PlayerIndex.tsx`) lists every game on the slate as a card (`PlayerIndexGame.tsx`): each team's Starters, then its Bench. A player's name has its own line and wraps rather than being cut off; his position and featured line ("Over 27.5 PTS · -112" with the book's tile) go under it, and the grade sits on the right. A line above the games explains the grade. It loads with `PlayerIndexSkeleton.tsx`, shows "No games tonight" when the slate is empty, says so when a team has no listed players, and an unknown league is not found.

### Wrapping on a phone

- **Names wrap; they are never cut off.** A player, team, zone, shot or play type name breaks onto a second line (`wrap-break-word`) rather than ending in "…". So does a stand-out's subject and a slip pick's subtitle, in every design.
- **Groups wrap whole.** Where a row holds groups, such as the time and network beside **Research matchup** on a game card, the line and its grade in the player header, or the consensus line under a game's score, each group is kept on one line and the next group starts a new one.
- **Headings and short text are balanced.** Classic's headings use `text-wrap-style: balance` and its paragraphs and list items `pretty` (in `globals.css`), so a wrapped line does not leave one word alone. Only the style is set, so text that is kept on one line stays on one line.
- **Punctuation stays with its word.** A `Term` is a button, and a line may break straight after one, so a full stop or comma that follows it goes in its `after` prop and never starts a line.

### Checking a page

`scripts/page-check.js` loads Classic's and Broadcast's pages in hidden frames at 360, 390, 430, 768, 1024 and 1280px and lists what would look broken: a page wider than the screen, something off screen without a sideways row to reach it, text clipped or cut by an ellipsis or a line clamp, text that overlaps, an area that scrolls up and down inside another one, more than one area scrolling up and down below 1024px (from there the page, the docked panel and the player page's roster and modules may scroll side by side), a sideways row with more to show but no fade, and a control whose centre, once scrolled into view, is covered so a tap would miss it. Broadcast's phone path (each matchup section, a duel, the lineup card, Change player and All markets) is in the `broadcast` set at 360, 390 and 430px.

1. Serve a production build (`npm run build && npx next start -p 3220`) and open any Classic page on it in a desktop-width browser tab. The dev server works too, but its frames load several times slower.
2. To check the slip with a long list, add eight or more picks first.
3. Paste the file into the console (or evaluate it), then run `await pageCheck()`. It lists the issues by width and page; nothing listed means the page is clean. Each page is audited once it has painted and then stopped changing, so a row's fade is in place before it is judged. Keep the tab in front while it runs: a browser slows a tab it is not showing.

`pageCheck.SETS` holds the cases, and `await pageCheck({ cases: pageCheck.SETS.pages })` runs one set:

- **pages**: Games, a game's four tabs (Lineups with both rotations, Team comparison with both offenses), the players index, two player pages (one with every lower module), Leaders with a category and a sample, the four not-found pages, at every width; and the filter drawer as a column at 1024 and 1280px.
- **docked**: every page with Stand Outs, then the slip, docked at 1280px.
- **sheets**: the Stand Outs and slip sheets on five pages below 1280px, and the roster and filter drawer sheets below 1024px.
- **menus**: the breadcrumb's menus at 1280px, with the panel closed and docked, and a `Term` popover on five pages at 390 and 1280px.
- **broadcast**: Broadcast's Games, the matchup on each section and with the full rotation, Players with Shot zones and with an overlay, Leaders with a category and on its chart, at every width; Games with Stand Outs and with the slip docked at 1280px; and Players with each sheet below 1280px. It is not part of `await pageCheck()` until the Broadcast redesign is finished; run it with `await pageCheck({ cases: pageCheck.SETS.broadcast })`.

A page counts as loaded once its `<main>` has hydrated and no loading skeleton is left on it, in every design.

**Phone mode.** `{ phone: true }` (on `pageCheck` or `pageCheck.here`) adds the phone rules from `docs/PHONE.md`: a control that answers less than a 44px square around its centre (`small tap`), bars that stay put taking more than a quarter of the screen while it scrolls (`chrome`, measured once the page has settled after the scroll, so a header that folds is measured folded), and a field under 16px, which iOS zooms in on (`zooms on focus`). It also tries the taps in the top bar and every navigation. It is off by default, so Classic's and Broadcast's reports are what they were; the phone tests turn it on. `pageCheck.here.open(entry)` and `pageCheck.here.audit()` (both return promises) are `here` in two steps, for a tool that looks at the page in between.

A case is a path, or an object with `path` and any of `widths`, `panel` (`"standOuts"` or `"slip"`, docked before the page loads), `open` (the label of the button that opens a sheet), `click` (a CSS selector, with `nth`), `sheet: true` for a sheet the URL opens itself, and `loading: true`. Pass `{ widths }` to narrow the widths. Cases with the same panel run four at a time, since the panel choice is saved for the whole browser. Progress and the last report are on `pageCheck.state`.

**Loading states.** Production pages are prerendered, so their skeletons never show there. Check them on the dev server with the network throttled (DevTools, or `Network.emulateNetworkConditions`) and `{ loading: true }`: the check waits for the styled skeleton, then audits it.

A case whose frame does not finish loading is retried once and then reported as "setup: …", which is the browser, not the page. A tab in the background draws only a couple of frames a second, and hidden frames then stall before they hydrate, so keep the tab on screen. When a busy browser leaves several pages unloaded, pass `{ parallel: 1 }`, or set the tab to the width you want (device emulation in DevTools), open the page and run `await pageCheck.here()`, or `pageCheck.here({ open: "Stand Outs" })` for a sheet.

**Fingerprints and bundle sizes.** To prove a design did not change, take a fingerprint before and after. Paste `scripts/fingerprint.js` into the console on the production server and run `await fingerprint()`. It loads the pages in `fingerprint.PAGES` (Studio, Classic and Broadcast) with the panel closed at 390 and 1280px and Stand Outs docked at 1280px, finishes running transitions, records every element's text, type, colours, borders, shadow and box, and keeps the result on `fingerprint.state.out`; `fingerprint.download()` saves it. Pass `{ pages, runs: [{ widths, panel }] }` to narrow it. Then `node scripts/fingerprint-diff.mjs before.json after.json [filter]` (plain or gzipped JSON) lists, per page, the elements added and removed, the ones that changed size and the most common style changes. `node scripts/bundle-sizes.mjs --chunks`, run in this folder after `npm run build`, prints each page's JavaScript, CSS, fonts and HTML, and which chunks carry which source files. The redesign baselines are kept with their screenshots in `../docs/history/`.

## Studio

### Studio's frame and panel

Studio has its own frame (`features/studio/shell/StudioShell.tsx`), rendered once by `(studio)/layout.tsx` so it stays put between pages. Moving between Games, Players, Leaders and a matchup keeps the current page on screen until the next one is ready. Games and Players are the main items in the rail (the tab bar on phones), Leaders is a smaller one below them, and Matchup counts as Games because it is reached from a game. Each page starts with one header (`StudioPageHeader.tsx`), above its scroll area so it stays put: a 44px row with the date, then the game, then the player, each a menu where there is a choice, and on a page with sections a row of section tabs under it. On a phone the crumbs scroll sideways on their own, opening on the last one, and the **Stand Outs** button stays pinned beside them; the game's tip time is left to the page below 640px. Players hides its player crumb below 1024px, where the picker row names the player. Every control in the header answers a 44px tap while drawing at its usual size: `tap-target` in `globals.css` grows the area a tap reaches with a pseudo-element, and the top bar's pills use it too. A page with tabs passes its scroll area as `scroller`: below 768px the crumb row then folds away on a scroll down and slides back on a scroll up (`hooks/useCollapsingHeader.ts`, with the rule in the pure `lib/headerCollapse.ts`), so only the tabs and the bars stay on screen. Folded, the row is inert and hidden. A page that keeps its own desktop row passes it as `wideRow`, which replaces the crumb row from 640px. The rail remembers the game and the player in front, so Players opens on the player last researched for that night.

On a phone Studio behaves like an app. Every control has a pressed fill (`active:`, the same fill as its hover) that shows the moment a finger lands; Studio turns off the browser's grey tap flash and the double-tap zoom (`globals.css`), and `hooks/usePressFeedback.ts` adds the touch listener iOS needs before it shows `:active`. The page on screen stays until the next one is ready, but a tapped tab is lit at once and, if the page takes more than 150ms, a thin line runs along the bottom of the top bar (`StudioPending.tsx`, fed by `hooks/useNavigationPending.ts`, which watches link taps; `lib/navPending.ts` decides which taps open another page). A new page fades in over 150ms (`hooks/usePageArrival.ts`), and sheets slide back down when the × or Escape closes them. Each page's scroll area is marked `data-page-scroller` and remembers its position for the tab's session (`hooks/useScrollMemory.ts`, `lib/scrollMemory.ts`): Back or Forward returns to it, a page already visited keeps it, and tapping the tab already open scrolls back to the top. Search fields ask for a Search key with no autocorrect or capitals, and Enter puts the keyboard away (`components/ui/searchInput.ts`); the slip's stake asks for a Done key and is 16px on a phone. While a field has focus the tab bar steps aside, and `interactive-widget=resizes-content` makes Android's keyboard shrink the page rather than cover it. The browser bar takes the top bar's colour, Harbor's too (`StudioTheme`). PickPilot installs to the home screen (`app/manifest.ts`, icons from `lib/appIcon.tsx`): it opens on Games, full screen, with the status bar over the top bar, which pads itself (`pt-safe`). All motion stops when the system asks for reduced motion.

On a phone (below 640px) the top bar is one 56px row that fits at 360px: the PickPilot mark, then **Original** | **Harbor** and **Studio** | **Broadcast**, in smaller type with a 44px tap area each. The mark is a placeholder (`PlaceholderMark` in `components/preview/PreviewChrome.tsx`, the favicon's tile and arrow) until there is an official logo. It opens a menu (`StudioLeagueMenu.tsx`, on `ChoiceMenu`): **Games**, then every league from `getLeagues`, the current one checked. Choosing another league keeps the Studio page and the color and drops the game, player and date (`switchLeagueHref` in `lib/routes.ts`), so adding a league to the data is enough for it to appear and work there. From 640px the wordmark and the league chip are back and the pills are their usual size. The phone tab bar is on every Studio page, the map included. Its tabs are 56px tall and the bar grows under them by the home indicator's room (`pb-safe`), so nothing sits in it.

The frame fills the window and never scrolls: each page scrolls inside its own areas. The Studio scope is `relative h-dvh overflow-clip`, so absolutely placed screen-reader labels stay inside it, and `clip` (unlike `hidden`) cannot be scrolled by focus or `scrollIntoView`. `globals.css` also turns off the window's overscroll while Studio or Classic is on screen (`html:has(.theme-studio, .theme-classic)`), so the page never bounces past its frame or pulls to refresh.

The side panel is the shared one described under Page layout, docked as a card with a 12px margin on every side (`features/studio/shell/StudioPanel.tsx`). A bar across the top of the card, the same width as the card, switches Stand Outs and the slip, and the card is always one of them. The slip itself is `StudioSlip.tsx`. A pick shows the bet, the matchup, the hit rate when the page had one (green from 80%, amber from 60%, red below), and the price. It does not show a book.

The widths at 1280px: the rail is 64px, so the page is 1216px with the panel closed and 872px with it open. Check a Studio change at 1280px with the panel open, where the page is narrowest.

### The map

**Broadcast** in the header opens `/nba/studio/map`. The top bar stays the one Studio uses, so switching to the map does not move it. The flight map (`components/research/map/BroadcastMap.tsx`) fills the window under the header, with no Stand Outs card and no docked slip, and a wider list of the night's games on its left (`StudioMapList.tsx`). The list scrolls on its own. Each row is a short stack: the tip and network, then each team's full name and record with its spread, moneyline and total on one line under the name, and **Research matchup**, which opens that game without choosing it first. Clicking the row still chooses the game, and so does a city or a flight. The chosen game's card stays at the bottom center of the map, short and narrow so the drawing stays visible. The tip and network sit at the top left, and each team's name lines up with its spread, moneyline and total. The chosen row in the list is filled and marked. The page itself does not scroll. The drawing uses Studio's type and the Original or Harbor field. Land is one step lighter than that field. Flights are white in Original and steel in Harbor. Choosing Broadcast again opens the map, still on that night and that game. Below 768px the list and the map take turns. The page opens on the list, which fills the space between the header and the tab bar and is the one thing that scrolls; each price there is 44px tall. **List | Map** sits above it (`?view=map`, kept with `replace`). Choosing a row stays on the list, and coming back from the map scrolls the chosen row into view. The map view draws the whole map with the chosen game's card under it rather than over it (`StudioMapSheet.tsx`): the tip and network, both teams with full names that wrap and their records, the trip that wraps too, and **Research matchup**, without the prices, which are in the list. Its × (`components/ui/CloseButton.tsx`, the same × the bottom sheet uses) leaves no game chosen: no lit flight, no card and no filled row, so the map has the room. Choosing a flight or a city, the same one included, brings the card back. One tap chooses: on the map only a mouse lights what it passes over, and focus lights a flight only from the keyboard, because a tap on a phone fires both and Safari takes a page that changes under the finger as the whole tap (`components/research/map/byMouse.ts`). Each flight's tap band is 18px wide on screen at any size. The map zooms (`zoomable` on `BroadcastMap`, `useMapZoom.ts`, the maths in `lib/map/zoom.ts`): a pinch or a drag on a phone, the wheel, a trackpad's pinch or a drag with the mouse, and the **+** and **−** buttons (`MapZoomControls.tsx`, under the drawing on a phone and over the ocean at the top left from 768px), with a third that shows the whole map again once zoomed. The states, flights, cities and their labels grow together, up to six times; a drag never chooses a game, and the drawing always covers the screen once it is larger than it. Broadcast's Games map does not zoom. On a phone the map keeps Studio's tab bar, and its **Slip** opens the slip as a sheet (`StudioPanel` with `sheetOnly`: never docked, no switch to Stand Outs, which the map has none of, and no column kept for the card, `dockable={false}` on `CollapsiblePanel`). From 768px the map has neither the rail nor the tab bar.

### Studio Matchup

The Matchup page is one scrolling page: **Odds**, **Court**, **Lineups**, **Players**, **Scoring share** and **Injuries**, held in one surface that is lighter than the page. The blocks on it are a step lighter again. Every title sits above its box, in the same face and size. Each section says so in words when its data is missing, instead of showing zeros. **Lineups**, **Players** and **Scoring share** each have their own switch under the title: **H2H**, **L5**, **L10**, **L20**, **'26-'27** and **'25-'26**. Lineups is `?window`, Players is `?players`, Scoring share is `?share`, and this season is left out of each. Changing one leaves the others as they are. Stand Outs follow Lineups. H2H is his games against tonight's opponent. L5 and L10 are this season. L20 is the last 20 games he played, from last season when this one is shorter. '25-'26 is last season. A player with no games in that sample reads "No games". **Court** is the drawing on its own, the full width of the section: the lines and the ten starters, with no ground behind it. Each half, and the ring around each starter, glows in that team's colour. A starter on the court opens his duel. **Lineups** follows: the five starters, each with his name, position, and points, rebounds and assists, with team efficiency beside them from a 48rem section. The bench is in Players. Team efficiency keeps **L3**, **L5** and **Season** (`?team`), because those are the windows its ranks are built for. **Players** lists the rotation by points, each player in his own box, three at a time: **Show more** adds the next three and **Show less** returns to the first three. **Scoring share** is next. Each team has a column of bars: a player's bar is his share of that team's points in the sample, and everyone past the five biggest shares is one bar, "The rest". A team with nobody who played in the sample says so. **Injuries** is last, with both teams side by side from a 36rem section. Each team says how many players are injured, or that none are. Each injured player has their own team-color mark.

- From 640px the context row (`StudioMatchupTop.tsx`, the header's `wideRow`) names the night, then the tip, the window and the network beside it. The two teams are centered on the row, whatever sits to either side. Below 640px the header's crumb row takes its place: the date, then the game as a two-line menu (the matchup over the tip and network), then **Stand Outs**; the records are in the Odds card. The sample lives on Lineups, Players and Scoring share, not in this row. The section tabs under it (`StudioMatchupBar.tsx`) sit in the header above the scroll area, so nothing scrolls under them, and span the width: Odds, Court, Lineups, Players, Scoring share and Injuries. Each is 44px tall. The underline follows the section in view, and the row scrolls sideways to keep that tab clear of its fades. On a phone the row above folds while reading down and comes back on a scroll up. The spread, moneyline and total stay in the Odds card and scroll away with it. The card has no venue line.
- The shortcuts (`components/ui/SectionNav.tsx`) are links to `#matchup-<section>`. A click scrolls the section to the top of the scroll area and moves focus to its title; a middle or modified click works as a normal link. While the page scrolls, the shortcut for the section in view is underlined and the URL's `section` follows it (`hooks/useSectionSpy.ts`, with the pure choice in `lib/activeSection.ts`).
- **Coming back keeps your choices.** Each section's games, the team-efficiency window, the stat, rotation and section live in the URL, so Back restores them, and with Activity the scroll position too. The last view is also remembered per game (`lastMatchup` in `recentStore`), so a **Research matchup** link to the same game, from the player hero, a game card or a crumb, opens on the same choices (`shared/useMatchupHref.ts`). The remembered view is added only after hydration, so the server and the first paint agree.

### Studio Players

The Players page uses the same arrangement as Broadcast Players, drawn in Studio's type and colors. From a 48rem page (`@3xl`, the page's own width) a roster column sits beside the research. Below that, one row names the player and **Change player** opens the roster as a sheet. The column has the two teams and **Both**, search, **Sort by** (Lineup, Grade, Hit rate) and **Featured stat** (All, PTS, REB, AST, 3PM, R+A). Each row is the headshot, name, position, featured line and grade; the row opens that player. On Shot zones a **vs** button under the row, named for the player across from him, puts the two on the court. Pressing it again takes the opponent off. The list stays where it is.

The research column is, in order: who he is (name in the headline face, position, matchup and tip), then the shared prop panel in Studio's price look (market tabs, the line and grade, Over and Under with no book mark, the sample, **All markets**, **Add to chart**, and the game bars). The roster row names the player, his position, the featured line and the grade. Numbers use the same text face as the rest of Studio. Under that, **Shot zones** and **Game log**. Shot zones is the half-court with the compare partner and the difference between them; Game log is the averages and the games in the sample. The PTS, REB, AST, 3PM and R+A switches on the court chart that market for the player already in front.

The market, sample, overlay, roster filters and compare partner are in the URL (`components/research/players/propsParams.ts`). Choosing another player or date clears the market. Stand Outs follow the market and the sample and name only the chart and the zones. A zone finding opens Shot zones. A positional duel on Matchup links here with its stat already charted.

## Phone

Studio and the map are being made phone-first, in phases. Every change to them follows the phone rules in [`docs/PHONE.md`](docs/PHONE.md): the widths to check, the most the fixed bars may take, the size of a tap target, nothing cut off, one area that scrolls, fields that do not zoom. Where things stood when that work began, and which phase fixes what, is in [`docs/phone-baseline/`](docs/phone-baseline/README.md). The phone tests (see "Tests") hold every page to those rules and to the list of problems still open. A change that reaches Studio or the map is done when `npm run verify` passes, which builds afresh and runs `check` and the phone tests; `.cursor/rules/mobile.mdc` says which changes that covers and what to do when a test fails.

## Folder map

```
src/
  app/                    Routes only. Each file loads data and hands it to a feature.
    layout.tsx            Fonts, metadata, URL-state adapter
    manifest.ts           The installed app: name, start page, colours, icons
    apple-icon.tsx        The iOS home-screen icon (180px)
    app-icon/[size]/      The manifest's icons (192, 512 and a maskable 512)
    globals.css           Design tokens and the few global styles
    [league]/
      layout.tsx          Passthrough, so a route group can opt out of the shell
      (app)/              Classic: top bar, rail, bottom tabs, side panel. layout.tsx wraps
                          everything in ThemeScope (the Classic scope)
        games/            Games board and the four game tabs (odds, lineups, injuries,
                          comparison); the game's layout draws the header and tabs
        players/          Player index and player research
        leaders/          Leaders
        @standouts/       The side panel's content: one file per page URL, plus default.tsx
      (broadcast)/        Full viewport, Broadcast's own frame. layout.tsx wraps everything in
                          ThemeScope and renders BroadcastShell once
        broadcast/        Broadcast Games (the map)
          matchup/        Broadcast Matchup (the court)
          players/        Broadcast Players
          leaders/        Broadcast Leaders
        @standouts/       Broadcast's Stand Outs: one file per Broadcast page, plus default.tsx
      (studio)/           Full viewport, Studio's own frame. layout.tsx loads the display face,
                          wraps everything in ThemeScope and renders StudioShell once;
                          not-found.tsx and error.tsx draw inside the frame
        studio/           Games cards
          matchup/        One game: odds, lineups and injuries
          players/        Player props, shot zones and the game log
          leaders/        Leaders
        @standouts/       Studio's Stand Outs: one file per Studio page, plus default.tsx

  components/
    ui/                   Building blocks with no knowledge of sports: Button, Card, Badge,
                          InsetRow, Tabs, SegmentedControl, ToggleChip, Sheet and LazySheet
                          (loads on first open), BottomSheet (Studio's phone sheet: grab handle,
                          one title row, swipe down to close), CloseButton (the 44px ×) and phoneLook (a design's phone
                          look: which sheet, and touchClass for shared controls' tap sizes), SheetPicker (one row that opens its choices as a sheet), SideScroller (a sideways row that opens at
                          either end and fades on the side with more; holdEnd keeps it at
                          the end while its box resizes) and useScrollFades (the same fade
                          for any sideways scroller, and useKeepInRow, which keeps the chosen
                          tab in view; fadeStart={false} leaves a sticky first column sharp), OptionalChoice (chips where one or none
                          is on), FigureLine (figures joined by " · " that wrap only
                          between figures), RangeSlider,
                          Skeleton, EmptyState, StandOutList;
                          ThemeScope (a design's
                          token values, and where its pop-ups portal to); AnchoredPopover (a
                          popover whose body, AnchoredPopoverBody, loads on first use); Term (an abbreviation with its
                          meaning on hover or tap); ChoiceMenu (a button that opens a short list,
                          or a bottom sheet on a phone in Studio) and ChoiceList (its options);
                          SectionNav (shortcuts to the sections of one page)
    shell/                Classic's frame: AppShell (the frame), TopBar with HeaderCluster, breadcrumb, desktop
                          rail (NavRail), phone tab bar (BottomNav) and navItems (their links),
                          PageColumn (the column every page sits in) and SidePanel (Classic's
                          card); shared by the designs: CollapsiblePanel, panelStore,
                          panelBoot and PanelBootScript (the panel that opens and closes),
                          PanelButton and SlipCount (the buttons that open it), PanelHeading
                          (the panel's title and hint), StandOutsMark, ContextBar (Studio's and
                          Broadcast's date › game › player row),
                          recentStore (the player last researched, Studio's last matchup view
                          and Classic's last tab per game) and recentPlayer (whether that
                          player belongs to the night in view); Classic's Breadcrumb draws
                          crumbs.ts (the pure date › game › player steps, menus where there
                          is a choice); icons (the line icons both designs use)
    research/             Price parts the designs share: PriceButton (a price with its
                          saved fill and check, and the Best tag when the data marks it best),
                          SlateOddsCell (one slate price in a design's look: Studio's board
                          shows the line over the odds, Broadcast's board adds the book), RuledOutChips,
                          BestTag with BestLineLegend (the one-line key above a board), and
                          ResearchMatchupLink (the quiet "Research matchup →" pill),
                          court/ (the court between the starter strips, shared by Broadcast
                          and Studio Matchup's Court view),
                          map/ (BroadcastMap, the flight map, with MapFlights, MapArenas, MapTips,
                          the zoom (useMapZoom, MapZoomControls) and byMouse (hover for a mouse only),
                          MiniFlight, MapGameCard and MapGameLines (a team's line and the trip,
                          cut short on the card or wrapped); Studio's Broadcast page and Broadcast's
                          Games map both draw it),
                          players/ (the roster, chart column, shot zones and game log
                          shared by Studio Players and Broadcast Players; CourtCompareStage
                          with SpatialCourt and ZoneList under a stage below 448px;
                          CourtDeltaPanel, the A against B card, with CourtDeltaStats and
                          CourtDeltaActions; propsParams and usePropSelection; useStepKeys
                          in `hooks/` steps the roster),
                          RememberedMatchupLink (Classic's, opening Lineups, or the game's last tab) and
                          FormTicks (over and under ticks)
      prop/               The player prop panel Studio and Broadcast share: PropPanel (controls,
                          markets drawer, chart) with PropControls, MarketsList, PropSides
                          (Over and Under prices in a design's look) and PropLogChart with
                          ChartOverlays (the Add to chart toggles; below 448px of the card,
                          L10 fits without scrolling and the Line sits under the bars)
    preview/              PreviewChrome: the wordmark, the placeholder mark (until there is a logo),
                          the Styles switch (Studio, and Broadcast for the full map;
                          `styleSwitchHref`) and the public preview
    media/                TeamLogo, PlayerAvatar, PlayerCutout (the headshot uncropped), BookBadge
                          (a sportsbook's tile) with sportsbooks.tsx (the books it reads),
                          useImageStatus (falls back when an image fails, even before
                          hydration), and imageUrls, the one file that builds image URLs

  features/               One folder per part of the product. Components here know the domain.
    games/                Games board: GamesBoard, DateTabs with useSlateDate (the night in view,
                          ?date), GameCard and MarketCell (a card and its prices),
                          GamesStandOuts and SlateDateStandOuts (one list per night)
    broadcast/            The Broadcast design, one folder per screen; broadcastParams.ts (?game, ?date),
                          useBroadcastMatchupHref (a matchup link that reopens the remembered section)
      shell/              BroadcastShell (the frame), BroadcastHeader (Stand Outs and Slip
                          buttons), BroadcastNav and broadcastNavItems (rail and phone tab bar),
                          BroadcastContextBar (date tabs › game › player), BroadcastPanel and
                          BroadcastPanelButton, BroadcastSkeletons, BroadcastDateTabs, featuredOverLeg (a
                          starter's featured Over as a slip leg), isTypingTarget
      games/              BroadcastScreen, BroadcastView (the summary line, then the board; or the
                          full map), BroadcastMapBand (the night and the chosen trip, with
                          Board | Map), BroadcastMapView (the full map with the chosen game's
                          card), MapViewSwitch (Board | Map),
                          BroadcastSlateBoard (filters, header, tip-time groups) with
                          BroadcastGameRow (one game: teams, prices, Research matchup),
                          BroadcastGamesStandOuts (one list per night)
      matchup/            MatchupScreen with matchupParams (?game, ?section, ?rotation), MatchupView,
                          MatchupHeader (teams, tip, trip, section tabs) and the four sections:
                          MatchupOdds, the shared court (`components/research/court/`), CourtInjuries,
                          MatchupComparison (RankRibbon, TeamHex, HexMerge, CourtStatBars);
                          MatchupStandOuts (one list per game)
      shared/             GameLinesTable (a game's teams and three prices, with GameLinesLabels
                          above), drawn by the Games rows and Matchup's Odds; broadcastOdds
                          (Broadcast's price tile, for lines and props)
      players/            BroadcastPropsScreen and PropsStandOuts. The roster, chart,
                          shot zones and game log live in `components/research/players/`
                          and Studio Players uses the same pieces
      leaders/            BroadcastLeadersScreen (the Leaders heading, Table | Chart), LeadersBoard
                          (filters with the Sample switch, podium and BroadcastLeadersTable, whose
                          rows are BroadcastLeaderRow; LeaderPrice in BroadcastLeaderBits is the
                          price with its book tile), LeadersChart (Edge Radar: EdgeRadarFilters, EdgeRadarView
                          with PropEdgeRadar and PropEdgeMatrix), leadersParams (?date, ?cat,
                          ?game, ?window, ?q, ?unique, ?view) and LeadersStandOuts (worked out
                          from the board's rows in the browser)
    studio/               The Studio design, one folder per screen:
      shell/              StudioShell (the frame), StudioHeader (the top bar), StudioLeagueMenu
                          (the phone's mark: Games and the leagues),
                          StudioNav and studioNavItems (rail and phone tab bar), StudioPageHeader
                          (every page's header: date › game › player, section tabs, the fold
                          on a phone), StudioPanel and StudioPanelButtons (Studio's
                          look over the shared PanelButton), StudioSlip,
                          StudioStandOuts (picks the list for the date, or the game,
                          sample and stat, in the URL),
                          StudioSkeletons, StudioPending (the page a tap is opening, and the
                          line under the top bar while it loads)
      shared/             What the screens share: styles.ts (title, card and label classes),
                          OddsButton (Studio's size of the shared PriceButton, and
                          studioOddsLook for the shared SlateOddsCell),
                          StudioSlateGrid (the slate's columns and the board header),
                          StudioTipMark, the search field,
                          useMatchupHref (adds the remembered matchup view), sample options
      map/                StudioMapScreen and StudioMapList: the full-page map at
                          `/studio/map`, with the night's games and odds on the left;
                          on a phone the list or the map, and StudioMapSheet (the chosen
                          game's card under the map)
      matchup/            StudioMatchupScreen (the page), StudioMatchupBar (the sticky
                          section row), useMatchupSections (shortcuts, scroll tracking, restore),
                          MatchupSection (a section's frame), matchupOptions; one file per
                          section: StudioMatchupOdds (the main lines), StudioMatchupLineups,
                          StudioMatchupCourt (StudioCourtField with TacticalCourt; below 448px
                          the tokens are still headshots and CourtDuelList opens the duels),
                          StudioMatchupInjuries, and the cards they use. SampleFigures draws
                          PTS, REB and AST: `rows` in a lineup card under 6.75rem (a label and
                          value each), the three-column stack from there. StudioTeamEfficiency
                          stacks each bar's label over the figures below 384px of the card
      players/            StudioPlayersScreen: Broadcast's roster-and-chart arrangement
                          (`components/research/players/`) in Studio's price look
      leaders/            StudioLeadersScreen with LeadersControls (sample, market, Grade A
                          only, search) and LeaderRowView (rank, player, matchup, hit rate
                          coloured green from 80%, amber from 60% and red below, grade
                          and price, with no book mark; the player column opens his page).
                          From the list's @2xl a row is one grid row (leadersLayout); below
                          it, two lines: the player and hit rate, then the grade and a
                          full-width price, so the line and price always show whole.
                          StudioLeadersStandOuts
      games/
      studioParams.ts     The URL state of every Studio screen
    game-detail/          GameHero and GameNav (the header, the tabs, RememberGameTab),
                          gameParams (?window, ?rotation, ?dir), GameTabToolbar; Lineups:
                          LineupsSection, StartingLineups, RotationTable, researchHref (a
                          player's link with the stat charted); Team comparison:
                          ComparisonSection, ComparisonRadarCard with RadarChart,
                          ComparisonBarsCard with StatBars; Odds: GameLinesCards; Injuries:
                          InjuryReport; WindowControl; GameStandOuts and WindowStandOuts (one list per tab)
    player-research/      PlayerIndex (the players index) with PlayerIndexGame (a game's
                          Starters and Bench) and PlayerIndexSkeleton; PlayerResearchPage (composition and the fallback),
                          PlayerResearchSkeleton (the page's loading state, in its own frame),
                          playerLayout (the frame's widths and edges, shared by the two), PlayerHeaderBand
                          (PlayerHeader with the line, grade and Filters, StatStrip, the stat
                          tabs), RosterSidebar, ActiveFilterBar (the filter chips above the
                          chart), PlayerSpotlight, PlayerStandOuts and PlayerIndexStandOuts,
                          ScopeToggle (last 5 or season in the lower modules), playerParams (URL state and
                          PLAYER_DEFAULTS: L10, no trend line), usePlayerFilters,
                          usePlayerReveal (opens the drawer or lower tab a stand-out points at),
                          FilterColumn and FilterDrawer, lowerTabs (the tabs and which one
                          shows a stand-out's target), LowerModules with ShotZones, ShotTypes,
                          PlayTypes (each on useProfileScope) and SimilarPlayers;
      chart/              HitRateChart (the card: headline, controls, filter chips, plot,
                          legend), ChartControls, HitRatePlot, TrendOverlay, BarTooltip, ChartLegend
    leaders/              LeadersBoard (header, sample switch and URL state), CategoryFilter,
                          LeadersTable (the one grid) with LeaderRow and leaderParts,
                          leadersParams (?cat, ?window), LeadersStandOuts and CategoryStandOuts
    slip/                 Research slip: slipStore and useSlip (the saved picks), SlipPanel
                          (SlipBody, the list every design's panel shows) with SlipLegCard
                          (one pick), SlipPriceButton (a price that saves to the slip, used by
                          Classic), legs (the leg builders),
                          slipCopy (the slip's titles, counts and empty state)
                          The original pages each have a …StandOuts file for the side panel.

  lib/
    research/             The maths. Pure functions, no React, fully unit tested.
      standOuts/          What stands out on each page, positives and concerns. One file per page
                          (a game's tabs: lines, lineups, injuries, comparison; player, slate
                          for the Games boards and the players index, leaders for both Leaders);
                          wording.ts (the sample and record phrases every finding uses);
                          gameLines.ts and props.ts (line records and featured props, shared
                          by the pages); signals.ts (recent form and the split without a teammate);
                          splits.ts (the zone, shot and play type findings both player pages
                          share); injuries.ts also lists who is ruled out (ruledOut);
                          playerMarket.ts (a player's market, given which splits the page draws);
                          studio/ holds Studio's Matchup and viewKeys (the keys a slot files its
                          lists under); parity.test.ts checks the two designs word shared findings
                          alike; broadcastLists.test.ts checks every Broadcast list
      studio/             The Studio screens' maths: duel edges, leaders, tip windows, signals,
                          breakdownLabels (zone, shot and play names, and which breakdown
                          view shows a stand-out's target)
      broadcast/          The Broadcast screens' maths: slate filter (with each filter's hint), tip-time groups, the night summary, prop log
                          (propLog, edgeScore, edgeLayout), prop queue, duels, court callouts,
                          court spots (where the starters stand and how big their tokens are),
                          rank ribbon and the props data (broadcastProps: the board, who the Players page opens on and his partner, which market it charts)
      sample.ts           The sample windows, how many games each takes (SAMPLE_WINDOW_SIZE),
                          and their labels for every switch (SAMPLE_LABELS, sampleOptions)
      logHeadline.ts      The one sentence over a player's chart, in both designs
      splitLabels.ts      Classic's names for shot types, play types and zones
      zones.ts            The five shot-zone labels (`COURT_ZONES`) and `zoneRows` for the
                          list under a narrow court; zoneShade.ts paints a zone from the
                          opponent's defensive rank
    map/                  Broadcast's map: projection, flight arcs, the flight tip and the
                          travel line (miles and time-zone shift), miniFlight (one trip cropped
                          for a small drawing), zoom (scale and position kept on screen, zooming
                          around a point); arena data stays in arenas.ts
    glossary.ts           Plain-English meaning of every abbreviation, stat code and grade
    color.ts              Contrast maths; themeContrast.test.ts checks every theme's text
    routes.ts             Every in-app URL is built here, with the game's tabs (GAME_SECTIONS)
                          and the rotation choices (ROTATION_OPTIONS) both designs use
    activeSection.ts      Which section of a page is in view
    headerCollapse.ts     When a page header's first row folds or opens while scrolling
    sheetDrag.ts          Where a dragged bottom sheet sits, and whether letting go closes it
    navPending.ts         Whether a tap on a link opens another page in this tab
    scrollMemory.ts       Where each page was scrolled to, for Back
    appColors.ts          Studio's Original bar and page colours for the manifest and the
                          browser bar; appColors.test.ts keeps them equal to globals.css
    appIcon.tsx           The home-screen icon, drawn as a PNG with next/og
    slateDate.ts          Which slate date a page opens on
    format.ts             Dates ("Tonight" or the weekday, for date menus), names, signed numbers
    flash.ts              Lights up the spot on the page a stand-out points at
    cn.ts                 Class-name helper

  data/
    types.ts              The shapes every screen reads
    repository.ts         The only door between the screens and the data
    fixtures/nba/         Hand-written teams, rosters, tonight's slate, Jayson Tatum's season
    generate/             Seeded generator that fills in everything else

  hooks/                  useMediaQuery, useSheetSide (bottom sheets on phones), useHydrated,
                          useLocateStandOut, useSectionSpy (follows the section in view and
                          scrolls to one, below a sticky header if there is one),
                          useCollapsingHeader (folds a header row on a scroll down),
                          useSheetDrag (swipe a bottom sheet down to close it),
                          usePressFeedback (lets iOS show pressed fills), useNavigationPending
                          (the page a tapped link is opening), usePageArrival (a page fades in),
                          useScrollMemory (a page's scroll position for Back; scrollPageToTop),
                          useGameTabMemory (records
                          a Classic game's tab) and useGameHref (a link that reopens it)

scripts/
  page-check.js           The page check, run in the browser (see "Checking a page"); the
                          phone tests load it too
  fingerprint.js          Every element's style and box on a set of pages, run in the browser
  fingerprint-diff.mjs    Compares two fingerprints, run with node
  bundle-sizes.mjs        JavaScript, CSS, fonts and HTML per page from a production build

e2e/phone/                The phone tests (Playwright), configured in playwright.config.ts
  cases.ts                The Studio and map pages and sheets they check
  audit.ts                Opens a case, takes its screenshot, runs the page check in phone mode
  knownIssues.ts          Problem keys, the comparison and the recording
  known-issues.json       The problems still open, per width and case; it only shrinks
  studio.spec.ts          One test per case and width
  homeBar.spec.ts         The tab bar and sheets clear a simulated home indicator
  header.spec.ts          The page header: a 44px crumb row, the fold on Matchup, the chosen tab in view
  sheet.spec.ts           The bottom sheet: one handle and title row, a 44px close, swipe and Escape
  native.spec.ts          A tapped tab lit at once and the loading line, scroll kept for Back and
                          re-tap to top, the search keyboard and the tab bar stepping aside, the
                          sheet sliding out, the browser bar colour, the manifest and its icons
  fit.spec.ts             Names, lines and prices marked data-fit show whole; the L10 chart
                          fits without scrolling; shot-zone pills stay hidden with a zone list
                          under the court; Matchup court lists five 44px duels; the map
                          opens on its list on a phone, its card shows whole and its ×
                          leaves no game chosen, and a desktop keeps the list beside the map
  mapZoom.spec.ts         One tap on a flight chooses its game; the zoom buttons, a pinch and a
                          drag zoom and move the map, and a drag chooses nothing
  recording.ts            Clears and merges a recording around the run

docs/
  DATABASE.md             Planned database structure (not built)
  PHONE.md                The phone rules for Studio and the map
  phone-baseline/         Where the phone work started: what was found, by phase, and the
                          screenshots of every case at 360, 390 and 430px
```

### The three rules that keep it tidy

1. **Pages get data from `src/data/repository.ts` and nowhere else.** Every function there is `async` and returns the types in `src/data/types.ts`. When the backend exists, each function body becomes a request and no page or component changes.
2. **Numbers are computed in `src/lib/research/`, not in components.** Hit rates, samples, filters, chart scales and leader rankings are pure functions with tests. A component receives finished values and draws them.
3. **Colours and type sizes come from tokens.** Use `bg-card`, `border-border`, `text-fg-muted`, `text-good-fg`, `text-label` and the others defined in `globals.css`. Do not put hex values or pixel font sizes in markup. Team colours are data.

### Themes and type scale

Each design keeps its own look by setting the same token names to its own values, not by using different class names. `globals.css` declares the root values in `@theme`; `.theme-classic`, `.theme-studio` and `.theme-broadcast` override them for everything inside them. `ThemeScope` applies the class and gives sheets and popovers a portal container inside it, so a pop-up keeps the theme of the page that opened it. Classic's scope is applied in `(app)/layout.tsx`, Studio's in `(studio)/layout.tsx`, Broadcast's in `(broadcast)/layout.tsx`. Broadcast uses Studio's surfaces, warm text and amber; the map and court sit on `stage`, which stays darker than every surface.

| Token | What it is for | Classic | Studio | Broadcast |
| --- | --- | --- | --- | --- |
| `text-caption` | Field labels, small notes | 11px | 12px | 11px |
| `text-label` | Controls, chips, secondary lines | 12px | 13px | 12px |
| `text-body` | Running text, prices | 14px | 14px | 14px |
| `text-name` | Player names | 16px | 16px | 16px |
| `text-title` | Card titles, team names | 20px | 22px | 20px |
| `text-headline` | Page titles | 28px | 28px | 28px |
| `font-display` | Titles and team names | Inter | Barlow Condensed | Inter |
| `bg-selected`, `text-selected-fg` | The chosen tab, filter or segment | Raised grey | Amber | Amber |
| `border-indicator` | The underline on the active tab | White | Amber | Amber |
| `bg-accent-soft`, `text-accent-fg` | The selected row, the current rail item | Amber tint | Amber tint | Amber tint |
| `text-menu-check` | The check mark on a menu's current choice (`ChoiceMenu`): the date, game and player menus | White, like the text | Amber | Amber |
| `bg-saved`, `text-saved-fg` | A price saved to the slip, with its check. Never green, which means best line | A lighter grey fill, white text | Amber tint, amber text | Amber tint, amber text |
| `text-action-fg` | A quiet text action that is not a price, such as **Research matchup** | Light grey | Amber | Amber |

Nothing in any design is smaller than 11px. The fills that used to be raw white or black classes have tokens of their own:

| Token | What it is for |
| --- | --- |
| `bg-tint` | Chip fill, row hover |
| `bg-control`, `bg-control-hover` | A quiet button or count pill, and its hover |
| `bg-highlight`, `text-highlight-fg` | Classic's white chosen pill (league chip, active game, chart toggles) and the text on it |
| `text-on-good` | Text on a green fill |
| `bg-scrim` | Behind an open sheet |
| `bg-away`, `fill-away`, `stroke-away` | The away team in the radar and its legend; amber in Broadcast |
| `bg-stage`, `fill-stage` | The ground under Broadcast's map and court drawings |
| `shadow-glow-away`, `shadow-glow-home`, `shadow-overlay` | A team token's glow, and the shadow under a floating overlay |
| `bg-good-pale` | The pale green in the shot-type bars |
| `shadow-thumb` | A slider handle lifted off its track |

In every design, words are sentence case, and Broadcast keeps its mono face for figures only. Studio uses Inter, and only its page titles, card titles and team names use the display face (`pageTitle`, `sectionTitle` and `teamName` in `features/studio/shared/styles.ts`). Abbreviations and grades are wrapped in `Term` with their meaning from `lib/glossary.ts` (`explain`, `explainStat`, `explainGrade`), in Classic too: the stat strip, the player's grade, the Sample and "Add to chart" labels, PPP, the rotation table's Grade, the Leaders headers and the players index's grade line. A `Term` is a button, so it never goes inside a link or another button; where a grade sits in one, a line above the list carries the `Term` instead.

ESLint (`THEME_BYPASS` in `eslint.config.mjs`) fails any file in the design folders that bypasses the tokens: a hex class, `white` or `black` (`bg-white`, `text-black/60`), a Tailwind palette colour (`text-slate-200`), `rgb(…)` or `hsl(…)` inside an arbitrary value, `text-[Npx]`, a named size (`text-xs` to `text-9xl`) or `tracking-[…em]`. The folders are `features/{studio,games,game-detail,player-research,leaders,broadcast}`, `components/shell`, `components/research`, and the `(app)`, `(studio)` and `(broadcast)` route groups. `components/preview` stays outside because Classic's Styles label keeps its letter spacing. Hand-drawn SVG charts may still pass raw colours as attributes. `src/lib/themeContrast.test.ts` checks that every design's text tokens stay readable (4.5:1) on their surfaces, and that Broadcast's stage stays its darkest surface.

Shared pieces that Broadcast also draws keep a few named sizes until Broadcast's slip and sheets get their pass: `text-xs` in `EmptyState`'s description, `SegmentedControl`'s md size, `Sheet` and the `StandOutList` rows, and `SlipLegCard` entirely.

To give another design its own values, add a `.theme-<name>` block next to the others, add the name to `Theme` in `ThemeScope.tsx`, and wrap that design's layout in `ThemeScope`. Keep apostrophes out of comments in `globals.css`: the CSS pipeline can drop the rule that follows one.

## Where the prototype's code went

| Prototype | Now |
| --- | --- |
| `state` object, `setScreen`, `renderAll` | Gone. Routes plus URL parameters hold the state; React re-renders. |
| `renderHeaderState` | `components/shell/TopBar.tsx`, `Breadcrumb.tsx`, `NavRail.tsx`, `BottomNav.tsx` |
| `renderGameBoardScreen` | `features/games/GamesBoard.tsx`, `DateTabs.tsx` |
| `renderGameCardComponent` | `features/games/GameCard.tsx`, `MarketCell.tsx` |
| `openGameResearch`, `selectGameSection` | Links from `lib/routes.ts`; tabs in `features/game-detail/GameNav.tsx` |
| `renderGameResearchScreen` | `app/[league]/games/[gameId]/layout.tsx`, `features/game-detail/GameHero.tsx` |
| `renderGameSectionBody` (Matchup, Players) | The Lineups tab: `LineupsSection.tsx`, `StartingLineups.tsx`, `RotationTable.tsx`; the Team comparison tab: `ComparisonSection.tsx`, `ComparisonRadarCard.tsx` with `RadarChart.tsx`, `ComparisonBarsCard.tsx` with `StatBars.tsx` |
| `renderGameSectionBody` (Lines, Injuries) | The Odds and Injuries tabs: `GameLinesCards.tsx`, `InjuryReport.tsx` |
| `renderWindowControlComponent`, `setWindowScope` | `features/game-detail/WindowControl.tsx`, `gameParams.ts` |
| `setMatchupDirection`, `setTeamCompView` | `gameParams.ts` (`?dir`). The radar and the bars now show side by side, so there is no view to switch |
| `renderPlayerWorkspaceScreen` | `features/player-research/PlayerResearchPage.tsx`, `PlayerHeaderBand.tsx`, `PlayerHeader.tsx`, `StatStrip.tsx`, `RosterSidebar.tsx`, `usePlayerFilters.ts` |
| `renderHeroChartSection` | `chart/HitRateChart.tsx` with `ChartControls.tsx`, `HitRatePlot.tsx`, `TrendOverlay.tsx`, `BarTooltip.tsx` and `ChartLegend.tsx`; `ActiveFilterBar.tsx`; scales in `lib/research/chart.ts`, the model and headline in `lib/research/view.ts` |
| `renderLowerPlayerModules` | `LowerModules.tsx`, `ShotZones.tsx`, `ShotTypes.tsx`, `PlayTypes.tsx`, `SimilarPlayers.tsx` |
| `renderFilterToolTray` | `FilterDrawer.tsx` |
| `selectStatFamily`, `setSamplePreset`, `setChartOverlayMetric`, `setLowerPlayerTab`, `toggleFilterPanel` | `playerParams.ts` (URL parameters; the sample opens on L10 and no overlay is on, where the prototype opened on the season with Opp Def) |
| `toggleFilterChip`, `removeFilterChip`, `resetAllFilters`, `updateFilterRange`, `applyRankPreset` | `lib/research/filters.ts` |
| `SUGGESTED_FILTERS`, `gameMatchesSingleFilter`, `getFilteredTatumGames` | `lib/research/filters.ts` (`FILTER_DEFS`, `matchesFilter`, `applyFilters`), `lib/research/sample.ts` |
| `STAT_FAMILIES`, `getStatValueForGame` | `lib/research/stats.ts` |
| `renderLeadersScreen`, `HIT_RATE_LEADERS_DATA` | `features/leaders/`; rows computed by `getLeaders` in `data/repository.ts`, selection in `lib/research/leaders.ts` |
| `renderDockedBetSlip`, `toggleBetSlipDock`, `toggleQuickBetSlip` | `features/slip/`, shown in `components/shell/SidePanel.tsx` |
| `renderTeamBadge`, `renderPlayerAvatar`, `NBA_TEAM_LOGOS`, `NBA_PLAYER_IDS` | `components/media/`, `data/fixtures/nba/teams.ts`, `headshots.ts` |
| `NBA_GAMES`, `MATCHUP_TEAM_STATS`, `GAME_PLAYERS`, `TATUM_GAMES` | `data/fixtures/nba/`, completed by `data/generate/` |

## What changed from the prototype

Fixed:

- **Every filter has its own data.** In the prototype 14 of the 22 filters read the same placeholder field. Each now tests its own field of the game log.
- **Nothing on screen is typed in by hand.** The stat strip, hit rates, slip count and leaders are computed from the game logs, so they always agree with the chart. Two prototype figures changed as a result: Tatum's points over 28.5 is 8 of 12, and Boston's record is 9-3 to match his 12 games.
- **Every game and every listed player works**, each with its own data. In the prototype only Knicks at Celtics and Jayson Tatum did.
- **Odds can be saved from anywhere**: game cards, rotation tables, game lines, the player header and the leaders board.
- **Phone layout.** Bottom tab bar, the slip, Stand Outs, filters and roster as sheets that rise from the bottom, pages that scroll as one, names that wrap, sideways-scrolling rows that fade at their edge, sideways-scrolling tables with a fixed name column, a chart that scrolls and opens bar details on tap, and leader rows that stack inside the board's columns.
- **Keyboard and screen-reader support.** Focus rings, labelled controls, arrow keys on the sliders, and loading, empty and not-found states.

Deliberately different:

- The slip starts empty and does not open by itself when a pick is added.
- "Clear all" and "Reset" clear filters only. The prototype also reset the sample window.
- The stat strip shows a difference from the season average only when a sample or filter narrows the games.
- Stat tabs appear only for stats that have a posted prop.
- The chart's left axis is fixed by the season's highest game, so bars do not change height when the sample changes.
- The roster sidebar lists bench players as well as starters.
- Game lines has a fourth card for the moneyline.
- The play-type module is titled "Play types". "Synergy" is a data vendor's name and should only be used if that vendor is licensed.
- Dates other than the sample slate show an empty state.
- Every page is left-aligned at one width, with a Stand Outs panel on the right, which the prototype did not have. The slip opens in that panel instead of in a dock of its own.
- The player page's filter drawer opens on the left, in the roster's place, so the side panel stays in view.
- The player chart opens on the last 10 games under one sentence about them, with no trend line; one can be added at a time.

## How to

### Add a page

1. Add a function to `src/lib/routes.ts` that builds its URL.
2. If it needs new data, add the type to `src/data/types.ts` and an `async` function to `src/data/repository.ts`.
3. Create the route file under `src/app/[league]/…/page.tsx`. Copy the shape of `src/app/[league]/leaders/page.tsx`: a plain function that returns `<Suspense>`, and inside it an `async` component that awaits `params` and loads data.
4. Build the screen in a new folder under `src/features/`, inside `PageColumn` so it lines up with every other page.
5. Give it stand-outs (next recipe). Without them the side panel says "Nothing stands out here".
6. If it belongs in the navigation, add it to `src/components/shell/navItems.ts` (Classic) or `src/features/studio/shell/studioNavItems.ts` (Studio). Each design's rail and phone tab bar read the same list.

### Add stand-outs to a page

1. Write the calculation in `src/lib/research/standOuts/<page>.ts`: a pure function that takes the data the page already loads and returns `StandOut[]` (`standOut.ts`). Sort each kind of finding strongest first and pass the kinds to `pickStandOuts`, which takes turns between them and stops at eight positives and eight concerns (`STAND_OUT_LIMIT`). Write the text with `standOuts/wording.ts`, so it names its market and sample the way every other finding does, and reuse a shared builder (`gameLines.ts`, `props.ts`, `lineups.ts`, `splits.ts`) when the other design already shows the same thing. Reuse the shared thresholds (`hitRateTone`, `formSwing`, `isSoftMatchup`, `isTopGrade`) so the panel agrees with the page. Add a test next to it.
2. Add a `…StandOuts` component to the page's feature folder that calls the function and renders `StandOutList`. Do not key the list by a filter. It keeps the rows that are still there, fades in a new one, and **Show more** stays as it was. Key it by the subject only when a different one should arrive from the start, such as the player (`key={research.player.id}`). If the page has URL state, compute one list per value on the server and let a small client component pick by the URL parameter (see `features/game-detail/GameStandOuts.tsx` and `WindowStandOuts.tsx`). Only the player page and Studio Leaders compute in the browser, because their filters combine too many ways to list them all. If a target can be hidden (a closed tab, the bench under Starters), the page listens with `useLocateStandOut`, shows it and calls `preventDefault`, so the light waits for it.
3. Add `src/app/[league]/(app)/@standouts/<same path as the page>/page.tsx` (for a Studio page, `(studio)/@standouts/…`). Copy `@standouts/leaders/page.tsx`: `<Suspense fallback={<StandOutListSkeleton />}>` around an `async` component that awaits `params`, calls the repository and hands the data to the feature's component. When the data is missing it renders an empty `StandOutList`; the page itself shows "not found".

Each calculation takes a `links: ResearchLinks` (`lib/routes.ts`) for the arrow on its rows, so the same finding opens the right design's page: pass `classicLinks(league)` from the original app and `studioLinks(league, date)` from Studio.

A stand-out is a finding with its numbers, never a typed-in sentence. It carries one figure (the number or short word the row leads with, such as "82%" or "OUT") and `targets`: the keys, from `standOuts/targets.ts`, of what it points at on the page, most specific first. Mark the element that shows each thing with `flashKey`, so selecting the stand-out can light it up. "Good" favours the Over or is a team strength. "Bad" works against the Over, is a team weakness or an unavailable player. Anything in between is left out, and a rate with too few games behind it is not called out.

### Show a price

1. Build the slip leg with a builder from `features/slip/legs.ts`, so the same pick has the same id on every page and shows as saved everywhere.
2. In Classic, draw it with `SlipPriceButton` (`features/slip/`); in Studio, with `OddsButton` (`features/studio/shared/`). Both are `PriceButton` underneath, which gives the saved fill (`bg-saved`) and its check. Pass `rest` for the resting fill (`bg-inset` on a card, the default `bg-raised` inside an inset row) and `check="corner"` where the cell is too narrow for an inline check.
3. Put the book's `BookBadge` next to the price inside the button, never its code as text.
4. Pass `best` only from the data (`isBest` on game markets and line offers). Props and leader rows have no best flag, so they show the tile alone. A board that shows Best tags puts one `BestLineLegend` above it.
5. Anything that is not a price, such as a link into the matchup, uses `ResearchMatchupLink` or another quiet text action, so it never looks like one.

### Add URL state to a page

1. Define the parameters with nuqs parsers in a `…Params.ts` file next to the feature (see `features/game-detail/gameParams.ts`).
2. Split the component in two: a view that takes values and callbacks as props, and a small container that reads the URL with `useQueryStates` and renders the view.
3. Export a `…Fallback` that renders the view with default values, and use it as the `<Suspense fallback>` around the container. The server shows the fallback; the browser swaps in the real state.

### Add a filter

All in `src/lib/research/filters.ts`:

1. Add its code to `FILTER_IDS`.
2. Add a row to `FILTER_DEFS` with its category, group and rule. If none of the existing rule kinds fits, add one to `FilterRule` and handle it in `matchesFilter`.
3. Add its labels in `buildFilterCatalog`.
4. If it needs a new opponent rank, add the metric to `OppRankMetric` in `src/data/types.ts` and to the generator in `src/data/generate/ranks.ts`.
5. Add a test to `filters.test.ts`.

The drawer, the chips, the URL and the hit-rate maths pick it up with no other change.

### Add a stat

1. Add the code to `StatId` in `src/data/types.ts`.
2. Add it to `STAT_IDS` and `STAT_FAMILIES` in `src/lib/research/stats.ts`, with how it is read from a box score.
3. Give players a prop for it in `src/data/generate/props.ts`. A stat tab appears for every stat a player has a prop on.

### Add a league

The first URL segment is the league, and every repository function takes it. To add one:

1. Add its id to `LeagueId` in `src/data/types.ts`.
2. Add fixtures under `src/data/fixtures/<league>/` and make `src/data/generate/dataset.ts` build a dataset per league (today it builds one).
3. Add the league to `generateStaticParams` in `src/app/[league]/layout.tsx`.
4. Move what is specific to basketball behind the league: the stat list (`lib/research/stats.ts`), positions, the filter list, and the half-court map in `ShotZones.tsx`. In the full product this is the `sports-config` package from the tech plan.
5. Return it from `getLeagues` in `src/data/repository.ts`. Studio's league menu on phones (`features/studio/shell/StudioLeagueMenu.tsx`) lists it from there and switches with `switchLeagueHref`. The league chip in the top bar from 640px (Studio's `StudioHeader.tsx`, Classic's `components/shell/TopBar.tsx`) is still plain text: make it open the same menu.

### Connect the real backend

1. Replace the body of each function in `src/data/repository.ts` with a request. Keep the signatures.
2. Delete `src/data/fixtures/` and `src/data/generate/`. Keep `types.ts`.
3. Change the two functions in `src/components/media/imageUrls.ts` to point at licensed image storage.

`docs/DATABASE.md` lists which tables each repository function will read.

## Next.js rules this project follows

This project uses Next.js 16 with Cache Components and partial prefetching switched on (`next.config.ts`). A few things differ from older Next.js versions:

- **`params` is a promise.** Pages and layouts are plain functions that pass `params` to an `async` child inside `<Suspense>`. Awaiting it at the top of the page would block the shared, prefetched shell.
- **Every dynamic segment has `generateStaticParams`**, so game and player pages are built ahead of time.
- **The side panel's content is a parallel route.** `(app)/@standouts/`, `(studio)/@standouts/` and `(broadcast)/@standouts/` mirror their group's page URLs, and the group's layout receives it as the `standouts` prop next to `children`. Each page URL needs a matching file there. `@standouts/default.tsx` covers any URL that has none; without it a full page load of that URL would be a 404. The slot stays in the tree even while the panel is closed (Studio renders it in a hidden element), otherwise the dev overlay reports the segment as dropped from rendering.
- **Functions cannot be passed from a server component to a client component.** This is why each URL-state container has a client `…Fallback` instead of receiving callbacks from the page.
- **No `Math.random()` or `Date.now()` while rendering.** The mock data uses a seeded generator and a fixed slate date (`SLATE_DATE` in `src/data/fixtures/nba/league.ts`), so the server and the browser always render the same thing. "Today" in the app means that date.
- **Redirects live in `next.config.ts`**, not in page files.
- **Anything saved in the browser** (the slip, the last game opened) is read through `useSlip()` or after `useHydrated()` is true, so the first render matches the server.

`AGENTS.md` points coding assistants at the Next.js documentation bundled in `node_modules/next/dist/docs/`.

## Tests

Unit tests sit next to the code they test (`*.test.ts`) and cover the research maths and the mock data:

- `src/lib/research/research.test.ts`, `filters.test.ts`: stats and their names in a sentence, hit rates, samples, the 22 filters and their URL form
- `src/lib/research/view.test.ts`, `logHeadline.test.ts`: what the player page shows for a given stat, sample and set of filters, and the sentence over its chart
- `src/features/player-research/lowerTabs.test.ts`: which tab under the player chart a stand-out opens
- `src/lib/research/leaders.test.ts`: leader selection, and that a leader's numbers match the player's page
- `src/lib/research/standOuts/*.test.ts`: what each page calls good or bad, the limits, and that small samples and missing data are never called out; `broadcastLists.test.ts`: every Broadcast list names its sample, stays off small samples, keeps its figure short and points at a spot; `parity.test.ts`: Classic Lineups and Studio Matchup, and a Classic player and Studio Players, word their shared findings identically for every sample
- `src/lib/research/availability.test.ts`: who counts as ruled out, the name and count a game card's out chip shows, and the order and words of an injury report
- `src/lib/research/broadcast/matchupTargets.test.ts`: which Broadcast Matchup section and rotation a stand-out opens
- `src/lib/research/broadcast/courtSpots.test.ts`: the starters on Broadcast's court never overlap or leave it, at any width
- `src/lib/research/broadcast/broadcastProps.test.ts`: who Broadcast Players opens on and his compare partner, worked out from the rotations alone, and which market it charts
- `src/lib/research/studio/*.test.ts`: the Studio screens' duel edges, leaders, tip windows, signals, which date, game and player a Studio page opens on, which market the player chart opens on and the sentence above it, and what each slate price shows (`slateCell.test.ts`: a missing line or price stays empty)
- `src/features/studio/shell/studioNavItems.test.ts`: which Studio item is active, and that the rail keeps the game and the remembered player
- `src/lib/routes.test.ts`: switching league keeps the Studio page and the color and drops the game, player and date; the Studio matchup and players URLs leave defaults out and keep one parameter order, a Classic game opens on Odds and adds `?rotation=full` only for the full rotation, a stand-out's game link opens the right tab or section in each design, Broadcast Matchup leaves Lineups and starters out, a stand-out's player link charts its stat (in Broadcast too), Broadcast Players and Leaders leave their defaults out, and old Broadcast Players `?view` links land on Shot zones or Leaders' chart
- `src/components/shell/crumbs.test.ts`: Classic's breadcrumb on each page, with a menu only where there is a choice, the game menu keeping the tab, and the game crumb on a player page opening its remembered tab
- `src/lib/format.test.ts`: ordinals, and the date menu's "Tonight" and game counts
- `src/lib/activeSection.test.ts`: which section counts as in view, including the bottom of the page and an empty page
- `src/lib/headerCollapse.test.ts`: a page header's first row stays open near the top, folds after 12px down and opens after 12px up, ignores the bounce at the bottom, and treats its own resize as a new start
- `src/lib/navPending.test.ts`: which link taps open another page in this tab (not a new tab, a download, another site or a jump on the same page)
- `src/lib/map/zoom.test.ts`: a zoom keeps the spot under the fingers in place, stays between the whole map and six times, never pulls the map's edge onto the screen once it is larger, and keeps it centred along a side where it is smaller
- `src/lib/scrollMemory.test.ts`: positions are recalled by page, capped at 50 pages, never negative, and broken storage reads as empty
- `src/lib/appColors.test.ts`: the manifest's colours equal Original's in `globals.css`
- `src/lib/sheetDrag.test.ts`: a dragged sheet follows the finger down and gives only a little upward; letting go past 120px, past 30% of a short sheet, or on a flick closes it, and above its resting place it stays
- `src/features/slip/legs.test.ts`: the game behind a slip pick, and the slip's wording
- `src/lib/glossary.test.ts`: that every abbreviation, stat code and grade on screen has a meaning
- `src/lib/themeContrast.test.ts`: that each theme's text tokens are readable on its surfaces
- `src/data/repository.test.ts`: that the mock data is complete and consistent, including that every book a price names is described and its tile is readable

The phone tests (`e2e/phone/`, Playwright) load every Studio and map case at 360px (Chromium), 390 and 430px (WebKit), run the page check on each in phone mode and compare what it finds with `e2e/phone/known-issues.json`. A problem not on that list fails, and so does one on the list that has gone, until its entry is removed: the list only shrinks. `npm run test:phone` builds the site and serves it on port 3220, or reuses a server already there (`npx next start -p 3220`). `npm run test:phone:record` rewrites the list and the screenshots in `docs/phone-baseline/`; after a fix, its diff should only remove entries. The rules are in `docs/PHONE.md`. `e2e/phone/homeBar.spec.ts` checks that the tab bar and the sheets clear an iPhone's home indicator: Playwright cannot give a page one, so it sets `--safe-bottom` on `<html>` to 34px, which `pb-safe` reads before `env(safe-area-inset-bottom)`. `e2e/phone/header.spec.ts` checks the page header: the crumb row is 44px on every page, on Matchup it folds after a scroll down so only the tabs sit under the top bar and comes back on a scroll up, the tab row follows the chosen section, and Players shows its date crumb whole. `e2e/phone/sheet.spec.ts` checks Studio's bottom sheet: one handle and one title row with a 44px close that overlaps nothing, Stand Outs named once, a long drag on the handle closing it and handing focus back, a short one springing back, Escape, and (at 360px, through Chromium's touch events) a pull on the body closing it. `e2e/phone/native.spec.ts` checks the app feel: with page loads held back, a tapped tab is current at once and the loading line shows; Back and a return to a tab keep the scroll position, and tapping the open tab scrolls to the top; a search field asks for a Search key and the tab bar steps aside while it has focus; the × plays the sheet's slide-out; the browser bar matches the top bar in Original and Harbor; the manifest is standalone and its icons are PNGs; and a tap shows no grey flash. These tests are not part of `npm run check` yet, because they need a build and installed browsers.

Classic and Broadcast have no browser tests. Their page check (`scripts/page-check.js`) and the fingerprint (`scripts/fingerprint.js`, compared with `scripts/fingerprint-diff.mjs`) are run by hand in the browser, and `scripts/bundle-sizes.mjs` measures a production build; see "Checking a page".

## Not in this project yet

- Database, API, sign-in, payments and live data feeds
- A service worker (the offline part of the PWA; the manifest and icons are built)
- Leagues other than the NBA
- An official logo. `PlaceholderMark` (Studio's phone top bar) and `src/app/icon.svg` (the favicon) stand in for it; `data-placeholder="logo"` marks the stand-ins in the page
- Licensed images: team logos and headshots load from NBA.com, which is fine for development and **not licensed for a public launch**
