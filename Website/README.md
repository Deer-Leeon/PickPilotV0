# PickPilot website

The PickPilot web app: NBA games, matchups, game lines, player prop research and a research slip. This is the single-file prototype (`pickpilot_nba_research_ui.html`) rebuilt as a real project, with every screen on its own route and every number computed from one set of data.

Games, Matchup, Players, Leaders and the map read 2026-27 from `src/data/fixtures/nba/real-schedule.json`. That season is left out of the URL, and an old `?season=2025` link opens it too. 9 Dec 2026 has no games, so the slate opens on 10 Dec. A player's chart and a matchup sample can still show his 2025-26 games. That year is not a second slate. `scripts/pull-odds.mts` writes `src/data/fixtures/nba/real-lines.json` from one Odds API call. A game in that file shows that saved spread, moneyline and total. A game with no Odds API line uses the opening line in `real-bdl-lines.json` when one was saved: FanDuel, then DraftKings, then BetMGM, then the first other book that posted the spread, moneyline and total. A game with neither shows no price and the words "No line was saved before tip." `scripts/pull-goat.mts` writes the lineups, box scores, the current injury list, team averages, per-game pace, player props and shot zones. The website reads those files and does not call a vendor while someone is browsing. Matchup draws the court from five posted starters, and the player list, scoring share and samples from the box scores. Team efficiency uses the team averages and the last three and last five games; a team with no season line is left out. Players and Leaders use the saved props and the box-score log, one night at a time. A player in `real-headshots.json` shows the NBA.com headshot for that person id. Anyone the map misses, and a broken image, shows initials. `scripts/map-headshots.mts` writes that map once from the public NBA roster. Grades, projected minutes, play types and shot types stay blank, because the feed does not have them. A final keeps no injury report. A game that has not started shows the saved current list. A green light sits beside each tip on the next night Games opens on: today when that day has games, otherwise the next night that does. There is no database, sign-in or payment yet. The planned database is described in [`docs/DATABASE.md`](docs/DATABASE.md). These JSON files are the stand-in for `player_game`, `lineup_version`, `offer` and the current injury list until that database is built.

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
| `npm run check` | Type check, lint and tests together. Run before every commit; any change outside the docs runs `verify` instead |
| `npm run verify` | `check`, then the phone tests on a fresh production build. The bar for done on any change outside the docs |
| `npm run test:phone:record` | Rewrites the phone tests' list of open problems and their screenshots |

The header shows the word PickPilot. On Studio, including the map, the top bar is one row that does not change from page to page: **Original** and **Harbor**, then **Studio** and **Broadcast**, at the right edge. A search for players and teams sits above the Stand Outs and slip card. An empty field lists the last few opened from here, then ten players on that night, the biggest last-five moves first. With nothing opened yet, that night's list is the whole menu. Below 1280px, where that card is a sheet, the same search opens from a button at the right of the top bar. Studio stays on the Studio page you are on. Broadcast opens the full map (`/nba/studio/map`) in Studio's type and colors. Stand Outs and the slip switch on a bar across the top of the docked card, and the card is always one of them, except on the map, where that card is left off. Every tab past Games is open.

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
| `/nba/studio/map` | **Broadcast**: the night on a map. A thin, scrollable list of the games sits on the left, each with its odds and **Research matchup**. Clicking a row, a city, or a flight chooses that game; its card stays at the bottom center of the map. On a phone the list is the page, and **List | Map** under the header switches to the map (`?view=map`), with the chosen game's card under it. Research matchup opens Studio Matchup. The page does not scroll as a whole. Original and Harbor are Studio's | none |
| `/nba/studio/matchup` | Studio **Matchup**, reached from a game: a game header that stays on screen, then Odds, Lineups and Injuries down one page | none |
| `/nba/studio/players` | Studio **Players**: the newest night that has a saved roster, then a roster column (a "Change player" sheet below a 48rem page) beside one player's chart, then Shot zones or the game log. A night with no roster opens that newest night | none |
| `/nba/studio/leaders` | Studio **Leaders**: the slate's props ranked by hit rate. One grid lines up the player, the hit rate (green from 80%, amber from 60%, red below), the grade and the price, with no book mark. The whole player column opens his page | none |
| `/nba/studio/team` | Studio **Team**, opened from search: this season's record and streak, the next or last game, a Win / Spread / Total chart, the same games in a short log, and this season's efficiency ranks for that club. The next or last game opens the matchup | none |

An unknown game, player or team shows "Not on the slate" inside Studio's frame (`(studio)/not-found.tsx`). An unknown league or page (`/xyz/studio`, `/nba/not-a-page`) shows the site's own not-found page (`app/not-found.tsx`), with a button back to tonight's games.

**Redirects** (`next.config.ts`, all temporary, each keeping the query string):

- `/` and `/nba` go to `/nba/studio`.
- Classic's addresses go to the matching Studio page: `/nba/games` to Games, a game (`/nba/games/[gameId]` and its old tabs) to Studio Matchup on the section that holds what the tab showed (`odds`, `lineups` or `injuries`), `/nba/players` and `/nba/players/[playerId]` to Studio Players (`?player=`), and `/nba/leaders` to Studio Leaders.
- The first Broadcast design's addresses go to Studio: `/nba/broadcast` and `/nba/games/concepts/broadcast` to the map, and `/nba/broadcast/matchup`, `/players` and `/leaders` to Studio's Matchup, Players and Leaders.
- Studio's old `/nba/studio/props` goes to `/nba/studio/players`.

The prototype's "VIEW" dropdown is gone. What it switched between is now a URL, so every state can be linked, bookmarked and reached with the back button:

| URL parameter | Page | Values |
| --- | --- | --- |
| `?palette=harbor` | Every Studio page and the map | Harbor colors. Original is left out |
| `?season=2025` | Every Studio page and the map | Ignored. The page opens on 2026-27 |
| `?date=2026-11-13` | Studio games | A slate date. Tonight is left out, and a night with no games is left out |
| `?game=nyk-bos` | Studio matchup | The game in front. That date's first game is left out |
| `?window=l5` | Studio matchup | `h2h`, `l5`, `l10`, `l20`, `season` (omitted), `prior`: Lineups, and the form Stand Outs. Hidden on Court. L5, L10, L20 and season stay inside 2026-27. H2H counts both seasons. `prior` is 2025-26 |
| `?players=l10` | Studio matchup | The same values: the Players section, on its own. This season is left out |
| `?share=h2h` | Studio matchup | The same values: Scoring share, on its own. This season is left out |
| `?team=l5` | Studio matchup | `l3`, `l5`, `season` (omitted): the sample for Team efficiency's ranks |
| `?stat=REB` | Studio matchup | `PTS` (omitted), `REB`, `AST`, `PRA`: the stat the duels and Stand Outs' form compare |
| `?rotation=full` | Studio matchup | Kept for old links. Lineups shows the starters; the bench is in Players |
| `?section=court` | Studio matchup | `odds` (omitted), `court`, `lineups`, `players`, `share`, `injuries`: the section in view. Follows the scroll, and the page opens on it. An old `comparison` value opens on Odds. An old `?lineup=court` opens Court |
| `?date=2026-11-13` | Studio players | A night with a saved roster. The newest such night is left out. A night with no roster opens that newest night |
| `?player=josh-hart` | Studio players | The player on the chart. The best grade on the slate is left out. Choosing one swaps the chart on the page |
| `?game=nyk-bos` | Studio players | The roster's game. The selected player's game is left out |
| `?stat=REB` | Studio players | The market on the chart, one the player has posted. His featured prop is left out, and a player or date change clears it |
| `?window=season` | Studio players | `l5`, `l10` (omitted), `season`, `prior`, `h2h`: the chart's sample and Stand Outs. L5, L10 and Season stay inside 2026-27. `prior` is 2025-26, and choosing it draws those games. H2H is against tonight's opponent in both seasons |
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
| `?team=bkn` | Studio team | The club. Required. Search opens this page |
| `?market=spread` | Studio team | `spread`, `total`. Win is left out |
| `?window=l5` | Studio team | `l5`, `l10`, `l20`, `prior`, `h2h`. This season is left out. L5, L10 and L20 stay inside 2026-27. `prior` is 2025-26. `h2h` is both seasons against the next or last opponent |
| `?ranks=l5` | Studio team | `l3`, `l5`. This season's ranks are left out. Last season has no ranks |
| `?date=2026-11-13` | Studio team | The slate night, so the next-game row matches the rest of the site. Tonight is left out |

Default values are left out of the URL.

### Page layout

Every page fills the page area of Studio's frame (`StudioShell`'s `<main>`) from its left edge. No page sets its own maximum width or centres itself. From 1280px the side panel's column is reserved under the top bar whether or not the panel is open, so the page keeps one width. The top bar runs the full width above that column.

Because the panel takes room from the page, the screen's width does not say how wide a page is: at 1280px the page is narrower than it is at 1100px. Anything that needs a certain width to fit (two cards side by side, a full name, an extra column) asks its container instead, with Tailwind container variants such as `@3xl:grid-cols-2` on a card or section marked `@container`: Players puts its roster column beside the research from a 48rem page, the Leaders rows go onto one grid row from the list's `@2xl`, and the matchup's sections pair their cards by their own width. Screen breakpoints are left for phone against desktop.

#### The side panel

Studio has one side panel (`components/shell/CollapsiblePanel.tsx`), 20rem wide on every page. It holds either the page's Stand Outs or the research slip. From 1280px its column is reserved under the top bar even while it is closed, and opening it fades the card into that room instead of narrowing the page. Stand Outs is open on a first visit, from 1280px, and the **Stand Outs** and **Slip · N** buttons open, swap or close it (`components/shell/PanelButton.tsx`, in Studio's look in `StudioPanelButtons.tsx`). Pressing the lit button closes it, pressing the other swaps it, and the × in its title row closes it and hands focus back to the button. It stays as the user left it (`components/shell/panelStore.ts`, saved as `pickpilot.panel`). A script in Studio's layout reads that choice before the first paint (`components/shell/panelBoot.ts`, rendered by `PanelBootScript.tsx`); `data-panel` on `<html>` marks it open. Adding a pick never opens it; the count in the button pulses instead. Below 1280px the panel is a sheet and the page does not narrow.

From 1280px the column also holds the search, above the card with a 16px gap. The card docks beside the page as a rounded card set apart by its shade and the space around it, never an edge. Below that it opens as a sheet, so the page never narrows on a laptop or phone. On a tablet the sheet slides in from the right; on a phone (below 640px, `hooks/useSheetSide.ts`) it rises from the bottom with rounded top corners, as tall as its content up to 85% of the screen, so a short slip stays short. Choosing a stand-out closes the sheet before the spot is lit, and so does following a link in it. Sheets load their code on first open (`components/ui/LazySheet.tsx`).

Every sheet picks its side with `useSheetSide`, so on a phone all of them rise from the bottom: the slip, Stand Outs and the player picker. A sheet scrolls as one area: its title row stays put and only the list under it moves, however many picks the slip holds.

On a phone a sheet is one component, `components/ui/BottomSheet.tsx`. `StudioShell` sets `PhoneLookProvider look="studio"` (`components/ui/phoneLook.tsx`), and `Sheet` then draws its bottom side as a `BottomSheet`. The same look gives shared controls their phone sizes below 640px: `touchClass(look, "max-sm:…")` adds the classes only under that look, so the segmented switches, Term buttons, **Research matchup**, the chart's overlay chips and the A against B buttons answer a 44px tap on a phone while every wider screen keeps their look. It has a grab handle, one title row (the title, or a `titleRow` in its place) with a 44px × close button, an optional `description` line, and a `size`: `fit` is as tall as its content up to 90% of the screen, `tall` always 90%, and `full` fills the screen. A drag down on the handle or the title row, or a pull down on the body while it is scrolled to its top, moves it with the finger; let go past 120px (or 30% of a short sheet), or with a flick, it slides away, otherwise it springs back (`hooks/useSheetDrag.ts`, with the rule in `lib/sheetDrag.ts`). Escape and the × close it too, sliding it back down, and focus goes back to what opened it. Stand Outs and the slip share one sheet whose title row is the **Stand Outs | Slip · N** switch, with the Stand Outs hint as its description (`sheetTitleRow`, `sheetDescription` and `sheetSize` on `CollapsiblePanel`); the map's slip sheet has the slip title alone. **Change player** opens a `full` sheet: the team switch, search, sort and featured stat stay put under the title, and only the names scroll. On a phone those filters drop the "Sort by" and "Featured stat" captions and sit in a short stack, with the stat chips on one sideways row. The search field stays 16px (`touch` on `PropRoster`). Below 640px the date menu opens as a `full` sheet and the game and league menus (`ChoiceMenu`) open as a `fit` sheet with 48px rows instead of a popover.

Studio dresses the card (`cardClassName`) and writes its own title row: see "Studio's frame and panel" below.

What it shows:

- **Stand Outs**: the **Positives** and **Concerns** about the page on screen, (see "Stand Outs" below). Each one leads with the single figure that makes it stand out, so it can be read at a glance. Selecting one lights that spot on the page, then the light fades; the arrow on a row opens the research behind it. The list follows the page's URL state, so it changes with the date, the stat window, the matchup's sample and stat, the Leaders filters, on Players the market and sample, and on a team the result and the sample. In the list, green and red appear only in the small marks (the group labels and the tile behind each row's figure). The `@standouts` slot stays mounted, hidden, while the slip is showing.
- **The research slip**: the saved picks, or the empty state.

#### Rows that scroll sideways

Every row that scrolls sideways fades on the side with more to see: the crumbs, the chart, the chart's overlay chips (`OptionalChoice`) and the breakdown views use `SideScroller`; the underlined tabs (`ButtonTabs`) and the Matchup shortcuts (`SectionNav`) use the same `useScrollFades` hook (`components/ui/useScrollFades.ts`). `SideScroller` can open at its end and, with `holdEnd`, stay there when its box narrows; a row whose first column is sticky passes `fadeStart={false}`, so that column stays sharp and only the far edge fades. A row of tabs keeps the chosen one in view, clear of the fades, with `useKeepInRow` (also in `useScrollFades.ts`), which scrolls the row, never the page.

#### Wrapping on a phone

- **Names wrap; they are never cut off.** A player, team or zone name breaks onto a second line (`wrap-break-word`) rather than ending in "…". So does a stand-out's subject and a slip pick's subtitle.
- **Groups wrap whole.** Where a row holds groups, such as the time and network beside **Research matchup**, each group is kept on one line and the next group starts a new one.
- **Punctuation stays with its word.** A `Term` is a button, and a line may break straight after one, so a full stop or comma that follows it goes in its `after` prop and never starts a line.

#### Stand Outs

The groups are called **Positives** and **Concerns** (`components/ui/StandOutList.tsx`). Each page keeps up to eight of each (`STAND_OUT_LIMIT` in `standOuts/standOut.ts`) and shows three; **Show N more** opens the rest of that group and **Show fewer** closes it. Changing a filter does not play the list again. A finding that is still there stays where it is, and its words update in place. One the filter drops is gone, and one it adds fades in (`standOutRows.ts`). **Show N more** stays as it was. Every finding is tied to the game or the market on screen, and every percentage or grade names its market and sample: "Over 14.5 R+A · 8 of 10 last 10", "BOS 1st Half -2.5 · covered in 9 of 12 games this season". The words come from `standOuts/wording.ts` (`samplePhrase`, `sampleRecord`, `overRecord`).

Where two pages show the same thing, they build it with the same function, so it reads the same: the Games board (`slate.ts`, `slateStandOuts`), the line records (`gameLines.ts`), the featured props (`props.ts`), recent form (`formStandOuts` in `lineups.ts`), injuries (`injuries.ts`), the zones (`splits.ts`), Leaders (`leaders.ts`, `leaderStandOuts`), and a player's market (`playerMarket.ts`, `playerMarketStandOuts`, given what the page draws: `STUDIO_PLAYER_SHOWS`). `studioLists.test.ts` builds every list the side panel can show and checks that each record names its sample, has at least five games behind it, carries one short figure and points at a spot.

Every page uses the same words for the same things: **Games**, **Players**, **Leaders**; **Research matchup** and **Research player**; **Sample** (L5, L10, Season, each with its definition); **Hit rate**; **Over** and **Under**; the section names in `STUDIO_MATCHUP_SECTION_LABELS`. An action that opens a player's research is read out as "Research" and his name.

By page:

- **Games**: the line records and players ruled out that the board shows, each naming its game ("CLE @ PHI"). Selecting one lights the price or the injury chip.
- **Matchup**: the game's line records (main and period lines), the featured props (hit rate, or the grade when the two disagree), the duels' form on the chosen stat and sample, and injuries with the boost they give. The slot builds one list per sample and stat. A bench player's finding lights him in Players.
- **Players**: for the market and sample on the chart: the hit rate, the grade, tonight's defense against his position, the zones the defense is good or bad at, recent form, a teammate who is out, and a back-to-back. A zone finding opens Shot zones. A finding about tonight lights the player header.
- **Leaders**: props that also hit in all of their last five, and props whose window rate hides a slide of three misses or more. The panel works from the same rows the board shows, so the date, game, market, sample and Grade A choice change it too (`leaders/StudioLeadersStandOuts.tsx`). Only the search box is left out.

#### Prices

Studio's Games page is an odds board. Original and Harbor in the top bar switch the whole page, including the header, rail and Stand Outs, between those two colors. Original is the near-black field with cool text, and a chosen control is white. Harbor shifts that ladder blue, and a chosen control takes the steel accent. The same choice covers Matchup, Players, Leaders, the map, the rail, Stand Outs and any sheet. One sticky header carries the Spread, Moneyline and Total labels, and every game card uses the same column template (`StudioSlateGrid.tsx`): the three price columns have a fixed width, so they line up down the whole slate. Below a 768px card the slate stacks, each team over its three prices. A team's name has its line to itself, with the record under it. One ruled-out player is named, the one with the most minutes, and a count opens the rest, so a long list never makes one game taller than the others. The Matchup page's Odds card uses the same grid. Its title sits above the card, and Spread, Moneyline and Total label the price columns. Each price sits in its own darker well, so the six boxes read apart from the card.

- A Studio price is the line over the odds (`o224.5` over `-110`, or just the moneyline), centered in one tile (`SlateOddsCell` with `plain`). It does not show the book or a Best tag.
- A price saves to the slip. Clicking anywhere else on the card opens the matchup, and so does the **Research matchup** pill on the card's top line: words in the action colour with no fill at rest, so it never looks like a price.

Studio shows no sportsbook on any price (`books: false` in `STUDIO_PRICE_LOOK`, `plain` in its slate looks). The shared price parts (`PropSides`, `SlateOddsCell`) can still draw a book's tile (`components/media/BookBadge.tsx`, with the books from `getSportsbooks`) for a look that asks for it, and `PriceButton` draws a green **Best** tag on a price the data marks best. The UI never decides which price is best.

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

Studio has its own frame (`features/studio/shell/StudioShell.tsx`), rendered once by `(studio)/layout.tsx` so it stays put between pages. Moving between Games, Players, Leaders, a matchup and a team keeps the current page on screen until the next one is ready. Games and Players are the main items in the rail (the tab bar on phones), Leaders is a smaller one below them, and Matchup and a team count as Games because each is reached from a game. Each page starts with one header (`StudioPageHeader.tsx`), above its scroll area so it stays put: a 44px row with the date, then the game, then the player, each a menu where there is a choice. The date menu groups the nights into preseason, the regular season, the play-in and the playoffs. Two rows choose a phase and then a month, and the list shows only that month's nights, in a frame that stays the same size on a wide screen. On a phone that sheet fills the screen. A team search narrows those nights to the clubs you pick, and each night shows those clubs as overlapping logos. An All button lists every club, best record first, without showing the record. A phase or a month leaves that list and shows that month's nights. Hovering a night shows that night's games beside the menu, growing down the screen when the night is long, and scrolling the rest behind a fade. On a page with sections a row of section tabs sits under the header. When the night on screen is not the current one, a button at the right of the header returns there in one click. It says **Tonight** when today has games, and the weekday of the next game day when today has none. The date beside the game is that game's own night, so a final never reads as tonight. The crumb row opens on the date so it stays in view. On a phone the crumbs scroll sideways on their own, opening on the last one, and the **Stand Outs** button stays pinned beside them; the game's tip time is left to the page below 640px. Players hides its player crumb below 1024px, where the picker row names the player. Every control in the header answers a 44px tap while drawing at its usual size: `tap-target` in `globals.css` grows the area a tap reaches with a pseudo-element, and the top bar's pills use it too. A page with tabs passes its scroll area as `scroller`: below 768px the crumb row then folds away on a scroll down and slides back on a scroll up (`hooks/useCollapsingHeader.ts`, with the rule in the pure `lib/headerCollapse.ts`), so only the tabs and the bars stay on screen. Folded, the row is inert and hidden. A page that keeps its own desktop row passes it as `wideRow`, which replaces the crumb row from 640px. The rail remembers the game and the player in front, so Players opens on the player last researched for that night.

On a phone Studio behaves like an app. Every control has a pressed fill (`active:`, the same fill as its hover) that shows the moment a finger lands; Studio turns off the browser's grey tap flash and the double-tap zoom (`globals.css`), and `hooks/usePressFeedback.ts` adds the touch listener iOS needs before it shows `:active`. The page on screen stays until the next one is ready, but a tapped tab is lit at once and, if the page takes more than 150ms, a thin line runs along the bottom of the top bar (`StudioPending.tsx`, fed by `hooks/useNavigationPending.ts`, which watches link taps; `lib/navPending.ts` decides which taps open another page). A new page fades in over 150ms (`hooks/usePageArrival.ts`), and sheets slide back down when the × or Escape closes them. Each page's scroll area is marked `data-page-scroller` and remembers its position for the tab's session (`hooks/useScrollMemory.ts`, `lib/scrollMemory.ts`): Back or Forward returns to it, a page already visited keeps it, and tapping the tab already open scrolls back to the top. Search fields ask for a Search key with no autocorrect or capitals, and Enter puts the keyboard away (`components/ui/searchInput.ts`); the slip's stake asks for a Done key and is 16px on a phone. While a field has focus the tab bar steps aside, and `interactive-widget=resizes-content` makes Android's keyboard shrink the page rather than cover it. The browser bar takes the top bar's colour, Harbor's too (`StudioTheme`). PickPilot installs to the home screen (`app/manifest.ts`, icons from `lib/appIcon.tsx`): it opens on Games, full screen, with the status bar over the top bar, which pads itself (`pt-safe`). All motion stops when the system asks for reduced motion.

On a phone (below 640px) the top bar is one 56px row that fits at 360px: the PickPilot mark, then the search button, then **Original** | **Harbor** and **Studio** | **Broadcast**, in smaller type with a 44px tap area each. The mark is a placeholder (`PlaceholderMark` in `components/preview/PreviewChrome.tsx`, the favicon's tile and arrow) until there is an official logo. It opens a menu (`StudioLeagueMenu.tsx`, on `ChoiceMenu`): the sports row across the top, then **Games**, then every league from `getLeagues`, the current one checked. Choosing another league keeps the Studio page and the color, and drops the game, player and date (`switchLeagueHref` in `lib/routes.ts`), so adding a league to the data is enough for it to appear and work there. The sports other than the NBA are on that row and do not open a page. From 640px the wordmark is back, and that same row sits beside it (`StudioSports.tsx`): NFL, NBA, NHL, CBB, Soccer, CFB, MLB and WNBA. Each picture is that league's own logo (`public/sports`, through `sportLogoUrl`), except Soccer, which is a ball because soccer is many leagues and has no one mark. The NBA is the filled chip. The row scrolls sideways once the bar runs out of room. It stays out of the phone's top bar, which is already full, and a second row there would take more than a quarter of the screen. The pills are their usual size from 640px. The phone tab bar is on every Studio page, the map included. Its tabs are 56px tall and the bar grows under them by the home indicator's room (`pb-safe`), so nothing sits in it.

The frame fills the window and never scrolls: each page scrolls inside its own areas. The Studio scope is `relative h-dvh overflow-clip`, so absolutely placed screen-reader labels stay inside it, and `clip` (unlike `hidden`) cannot be scrolled by focus or `scrollIntoView`. `globals.css` also turns off the window's overscroll while Studio is on screen (`html:has(.theme-studio)`), so the page never bounces past its frame or pulls to refresh.

The side panel is the one described under Page layout, docked as a card with a 12px margin on every side (`features/studio/shell/StudioPanel.tsx`). Above that card, with a 16px gap, is the search (`StudioFinder.tsx`): players and teams, matched as you type, from the saved names. An empty field lists the last few opened from here, and under them ten players on that night, the biggest last-five moves first (`lib/search/trending.ts`). With nothing opened yet, that night's list is the whole menu. A row opens that player's chart, or the club's page, on the slate night. The next or last game on that page opens the matchup. Below 1280px the box is a sheet opened from the top bar, because the card is not docked. A bar across the top of the card, the same width as the card, switches Stand Outs and the slip, and the card is always one of them. The slip itself is `StudioSlip.tsx`. A pick shows the bet, the matchup, the hit rate when the page had one (green from 80%, amber from 60%, red below), and the price. It does not show a book.

The widths at 1280px: the rail is 64px, so the page is 1216px with the panel closed and 872px with it open. Check a Studio change at 1280px with the panel open, where the page is narrowest.

### The map

**Broadcast** in the header opens `/nba/studio/map`. The top bar stays the one Studio uses, so switching to the map does not move it. The flight map (`components/research/map/BroadcastMap.tsx`) fills the window under the header, with no Stand Outs card and no docked slip, and a wider list of the night's games on its left (`StudioMapList.tsx`). The list scrolls on its own. Each row is a short stack: the tip and network, then each team's full name and record with its spread, moneyline and total on one line under the name, and **Research matchup**, which opens that game without choosing it first. Clicking the row still chooses the game, and so does a city or a flight. The chosen game's card stays at the bottom center of the map, short and narrow so the drawing stays visible. The tip and network sit at the top left, and each team's name lines up with its spread, moneyline and total. The chosen row in the list is filled and marked. The page itself does not scroll. The drawing uses Studio's type and the Original or Harbor field. Land is one step lighter than that field. City letters step aside for a logo, a shared state splits between the two clubs, and clicking a logo or its part of the state chooses that game. The other flights are white. The chosen flight is the one green line, and it is moving. Choosing Broadcast again opens the map, still on that night and that game. Below 768px the list and the map take turns. The page opens on the list, which fills the space between the header and the tab bar and is the one thing that scrolls; each price there is 44px tall. **List | Map** sits above it (`?view=map`, kept with `replace`). Choosing a row stays on the list, and coming back from the map scrolls the chosen row into view. The map view draws the whole map with the chosen game's card under it rather than over it (`StudioMapSheet.tsx`): the tip and network, both teams with full names that wrap and their records, the trip that wraps too, and **Research matchup**, without the prices, which are in the list. Its × (`components/ui/CloseButton.tsx`, the same × the bottom sheet uses) leaves no game chosen: no lit flight, no card and no filled row, so the map has the room. Choosing a flight or a city, the same one included, brings the card back. One tap chooses: on the map only a mouse lights what it passes over, and focus lights a flight only from the keyboard, because a tap on a phone fires both and Safari takes a page that changes under the finger as the whole tap (`components/research/map/byMouse.ts`). Each flight's tap band is 18px wide on screen at any size. The map zooms (`zoomable` on `BroadcastMap`, `useMapZoom.ts`, the maths in `lib/map/zoom.ts`): a pinch or a drag on a phone, the wheel, a trackpad's pinch or a drag with the mouse, and the **+** and **−** buttons (`MapZoomControls.tsx`, under the drawing on a phone and over the ocean at the top left from 768px), with a third that shows the whole map again once zoomed. The states, flights, cities and their labels grow together, up to six times; a drag never chooses a game, and the drawing always covers the screen once it is larger than it. On a phone the map keeps Studio's tab bar, and its **Slip** opens the slip as a sheet (`StudioPanel` with `sheetOnly`: never docked, no switch to Stand Outs, which the map has none of, and no column kept for the card, `dockable={false}` on `CollapsiblePanel`). From 768px the map has neither the rail nor the tab bar.

### Studio Matchup

The Matchup page is one scrolling page: **Odds**, **Court**, **Lineups**, **Players**, **Scoring share** and **Injuries**, held in one surface that is lighter than the page. The blocks on it are a step lighter again. Every title sits above its box, in the same face and size. Each section says so in words when its data is missing, instead of showing zeros. **Lineups**, **Players** and **Scoring share** each have their own switch under the title: **H2H**, **L5**, **L10**, **L20**, the season on screen and **'25-'26**. Lineups is `?window`, Players is `?players`, Scoring share is `?share`, and the season sample is left out of each. Changing one leaves the others as they are. Stand Outs follow Lineups. L5, L10 and L20 are his last 5, 10 and 20 games this season. H2H is his games against tonight's opponent in both saved seasons. '25-'26 is every game he played in 2025-26. A player with no games in that sample reads "No games". **Court** is the drawing on its own, the full width of the section: the lines and the ten starters, with no ground behind it. Each half, and the ring around each starter, glows in that team's colour. A starter on the court opens his duel. **Lineups** follows: the five starters, each with his name, position, and points, rebounds and assists, with team efficiency beside them from a 48rem section. The bench is in Players. A projected lineup is labelled Expected starters and says it is not locked in. A confirmed lineup adds no words. Team efficiency keeps **L3**, **L5** and **Season** (`?team`), because those are the windows its ranks are built for. **Players** lists the rotation by points, each player in his own box, three at a time: **Show more** adds the next three and **Show less** returns to the first three. **Scoring share** is next. Each team has a column of bars: a player's bar is his share of that team's points in the sample, and everyone past the five biggest shares is one bar, "The rest". A team with nobody who played in the sample says so. **Injuries** is last, with both teams side by side from a 36rem section. Each team says how many players are injured, or that none are. Each row is the player, the short reason from the report and his status. The date, the game and the rest of the write-up stay off the row, and a stand-out uses that same short reason.

- From 640px the context row (`StudioMatchupTop.tsx`, the header's `wideRow`) names the night, then the tip, the window and the network beside it. The jump to today, or to the next game day, sits at the right of that row, away from the tip. The two teams are centered on the row, whatever sits to either side. Below 640px the header's crumb row takes its place: the date, then the jump to today as the word itself (Tonight, or the next game day) with no filled pill, then the game as a two-line menu (the matchup over the tip and network). **Stand Outs** stays at the right of the row; the records are in the Odds card. The sample lives on Lineups, Players and Scoring share, not in this row. The section tabs under it (`StudioMatchupBar.tsx`) sit in the header above the scroll area, so nothing scrolls under them, and span the width: Odds, Court, Lineups, Players, Scoring share and Injuries. Each is 44px tall. The underline follows the section in view, and the row scrolls sideways to keep that tab clear of its fades. On a phone the row above folds while reading down and comes back on a scroll up. The spread, moneyline and total stay in the Odds card and scroll away with it. The card has no venue line.
- The shortcuts (`components/ui/SectionNav.tsx`) are links to `#matchup-<section>`. A click scrolls the section to the top of the scroll area and moves focus to its title; a middle or modified click works as a normal link. While the page scrolls, the shortcut for the section in view is underlined and the URL's `section` follows it (`hooks/useSectionSpy.ts`, with the pure choice in `lib/activeSection.ts`).
- **Coming back keeps your choices.** Each section's games, the team-efficiency window, the stat, rotation and section live in the URL, so Back restores them, and with Activity the scroll position too. The last view is also remembered per game (`lastMatchup` in `recentStore`), so a **Research matchup** link to the same game, from the player hero, a game card or a crumb, opens on the same choices (`shared/useMatchupHref.ts`). The remembered view is added only after hydration, so the server and the first paint agree.

### Studio Players

Clicking Players opens tonight's board: a headshot strip of the best hit rates, then one row per player with his line, last 10, hit rate and defense rank. From 1280px the side card shows the best last-10 hit rates in the league, from each team's latest final: the top three as cutouts, the best in the middle and larger, those three listed under the faces, then the next best under that. Search and the stat chips do not change that list. Stand Outs or the slip covers that list. A row opens that player, and All players returns to the board.

Under the header, the player's name row carries his next game (`PlayerGameBar.tsx`, on the same row as the headshot in `PropPlayerHeader.tsx`). It is the same closed matchup as the Matchup header (`StudioMatchupPair.tsx`): each side is the logo, the abbreviation and the record, with the score once the game has one. **Next Game:** sits on its left, with the tip and the window on the line under that label. A game already started or finished is labeled Live, Final or Postponed instead. That matchup is the game menu. From a 48rem page (`@3xl`, the page's own width) a roster column sits beside the research. Below that, **Change player** sits beside his name and opens the roster as a sheet that fills the phone, with the filters locked under the title while the names scroll. The column has the two teams and **Both**, search, **Sort by** (Lineup, Grade, Hit rate) and **Featured stat** (All, PTS, REB, AST, 3PM, R+A). Each row is the headshot, name, position, featured line and grade; the row opens that player. Shot zones draws the player lined up across from him on the same court, with the difference in the card on the right. **Swap** puts that player in front. When the lineup names no one across from him, that card is where he shoots and how tonight's defense ranks those zones. When that lineup is still expected, the card is titled Expected matchup and says it is not locked in.

The research column is, in order: who he is (name in the headline face, position, and his next game on that same row), then the shared prop panel in Studio's price look (market tabs, the line and grade, Over and Under with no book mark, the sample, **All markets**, **Add to chart**, and the game bars). The bars are 24px wide with rounded corners, set close together and centered when the sample is short, on a short plot so the court starts on the first screen. Filters stays on the right edge of the card, and Clear all sits to its left. The panel eases open there and squeezes the chart left. Add to chart sits on the left. Clear all puts the sample back to this season's last 10. Opp Rankings keeps games by how many points his position group had scored on that opponent before the night. One is the toughest, and a night without that rank stays out. Out on a teammate keeps the games he sat. The number under his name is the charted average without him minus the average with him, and it appears only when both sides have two games. Filters opens on the right of that card (a sheet on a phone) and the bars and the sample rates use the same games. A night his team played without him stays on the chart, with the opponent and the date and the word Out, and no bar. That includes a boxed team game that left him off the sheet. It is not a zero and it is not in the sample. The roster row names the player, his position, the featured line and the grade. Numbers use the same text face as the rest of Studio. Under that, **Shot zones** and **Game log**. Shot zones is the half-court. The player lined up across from him is drawn on it too, and the difference sits in the card on the right. With no one across from him, that card is where he shoots and how tonight's defense ranks those zones. When the lineup is still expected, the card is titled Expected matchup and says it is not locked in. Under the court, two columns sit side by side. One says how similar players did on points against tonight's opponent. A row opens that player's page on the night he played. The other says how he has done on tonight's points line, in his five newest games. Game log is this season's averages, the 2025 average, and the games in the sample. Choosing 2025 draws last season's games. The PTS, REB, AST, 3PM and R+A switches on the court chart that market for the player already in front.

The market, sample, chart filters, overlay and roster filters are in the URL (`components/research/players/propsParams.ts`). Choosing another player swaps the chart and Stand Outs on the page, because that night's research is already loaded. Choosing a date loads that night. Either one clears the market. With no player in the address, Stand Outs name the night's board: a high hit rate, a low one, and a soft defense. With a player set, they follow the player, the market and the sample and name only the chart and the zones. A zone finding opens Shot zones. A positional duel on Matchup links here with its stat already charted.

## Phone

Studio and the map are phone-first. Every change follows the phone rules in [`docs/PHONE.md`](docs/PHONE.md): the widths to check, the most the fixed bars may take, the size of a tap target, nothing cut off, one area that scrolls, fields that do not zoom. Where things stood when that work began, and which phase fixed what, is in [`docs/phone-baseline/`](docs/phone-baseline/README.md). The phone tests (see "Tests") hold every page to those rules and to the list of problems still open. A change outside the docs is done when `npm run verify` passes, which builds afresh and runs `check` and the phone tests; `.cursor/rules/mobile.mdc` says what to do when a test fails.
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
          matchup/        One game: odds, court, lineups, players, scoring share and injuries
          players/        Player props, shot zones and the game log
          leaders/        Leaders
          team/           One club: record, next game, result chart, log and ranks
          map/            The full-page map
        @standouts/       Studio's Stand Outs: one file per Studio page, plus default.tsx
        @rail/            The Players side card's top performers; default.tsx is empty on every other page

  components/
    ui/                   Building blocks with no knowledge of sports: Button, Badge, Tabs
                          (ButtonTabs), SegmentedControl, ToggleChip, Sheet and LazySheet
                          (loads on first open), BottomSheet (the phone sheet: grab handle,
                          one title row, swipe down to close), CloseButton (the 44px ×) and phoneLook (the
                          phone look: which sheet, and touchClass for shared controls' tap sizes), SheetPicker
                          (one row that opens its choices as a sheet), SideScroller (a sideways row that opens at
                          either end and fades on the side with more; holdEnd keeps it at
                          the end while its box resizes) and useScrollFades (the same fade
                          for any sideways scroller, and useKeepInRow, which keeps the chosen
                          tab in view; fadeStart={false} leaves a sticky first column sharp), OptionalChoice (chips where one or none
                          is on), Skeleton, EmptyState, StandOutList (with standOutRows and useStandOutRows);
                          ThemeScope (the design's token values, and where its pop-ups portal to);
                          AnchoredPopover (a popover whose body, AnchoredPopoverBody, loads on first use);
                          Term (an abbreviation with its meaning on hover or tap); ChoiceMenu (a button that
                          opens a short list, or a bottom sheet on a phone) and ChoiceList (its options);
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
                          the line over the odds), RuledOutChips, BestTag, ResearchMatchupLink
                          (the quiet "Research matchup →" pill) and FormTicks (over and under ticks);
      court/              The court Studio Matchup's Court draws: TacticalCourt, CourtLineupTokens
                          and CourtDuelOverlay
      map/                BroadcastMap, the flight map, with MapFlights, MapDeparture, MapArenas, MapTips,
                          the zoom (useMapZoom, MapZoomControls) and byMouse (hover for a mouse only),
                          MiniFlight, MapGameCard and MapGameLines (a team's line and the trip,
                          cut short on the card or wrapped); the map page draws it
      players/            Studio Players' roster, chart column, shot zones and game log;
                          CourtCompareStage with SpatialCourt and ZoneList under a stage below 448px;
                          CourtDeltaPanel, the A against B card, with CourtDeltaStats and
                          CourtDeltaActions; propsParams and usePropSelection; useStepKeys
                          in `hooks/` steps the roster
      prop/               The player prop panel: PropPanel (controls, markets drawer, chart) with
                          PropControls, MarketsList, PropSides (Over and Under prices) and
                          PropLogChart with ChartOverlays (the Add to chart toggles; below 448px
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
                          (the sports beside the wordmark; only the NBA is a league),
                          StudioLeagueMenu (the phone's mark: the sports, Games and the leagues),
                          StudioTheme (the browser bar's colour),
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
                          StudioTipMark, StudioSearchField, teamAccent (a team's colour on a card),
                          useMatchupHref (adds the remembered matchup view)
      games/              StudioGamesScreen and StudioFaceOffCard (one game on the board)
      map/                StudioMapScreen and StudioMapList: the full-page map at
                          `/studio/map`, with the night's games and odds on the left;
                          on a phone the list or the map, and StudioMapSheet (the chosen
                          game's card under the map)
      matchup/            StudioMatchupScreen (the page), StudioMatchupTop (the context row),
                          StudioMatchupBar (the sticky section row), useMatchupSections (shortcuts,
                          scroll tracking, restore), MatchupSection (a section's frame),
                          MatchupSampleControl, matchupOptions; one file per section:
                          StudioMatchupOdds (StudioMainLinesCard), StudioMatchupCourt (StudioCourtField
                          with TacticalCourt; below 448px the tokens are still headshots and
                          CourtDuelList opens the duels), StudioMatchupLineups (with
                          StudioTeamEfficiency, StudioTeamRadar and PositionalDuelMatrix),
                          StudioMatchupPlayers, StudioShareBars and StudioMatchupInjuries
                          (StudioInjuryImpact). SampleFigures draws PTS, REB and AST: `rows` in a
                          lineup card under 6.75rem (a label and value each), the three-column
                          stack from there. StudioTeamEfficiency stacks each bar's label over
                          the figures below 384px of the card
      players/            StudioPlayersScreen: the board when the address names no player, otherwise the roster and chart. PlayerBoard is the strip and the list. PlayerGameBar is the closed matchup, labeled Next Game
                          (`components/research/players/`) in Studio's price look; PropsStandOuts
      leaders/            StudioLeadersScreen with LeadersControls (sample, market, Grade A
                          only, search) and LeaderRowView (rank, player, matchup, hit rate
                          coloured green from 80%, amber from 60% and red below, grade
                          and price, with no book mark; the player column opens his page).
                          From the list's @2xl a row is one grid row (leadersLayout); below
                          it, two lines: the player and hit rate, then the grade and a
                          full-width price, so the line and price always show whole.
                          StudioLeadersStandOuts
      team/               StudioTeamScreen (the page), TeamResultChart, TeamGameLog,
                          TeamRanks, TeamStandOuts and teamParams. Search opens it;
                          the next or last game opens the matchup
      studioParams.ts     The URL state of every Studio screen
    slip/                 Research slip: slipStore and useSlip (the saved picks), legs and
                          featuredOverLeg (the leg builders), slipCopy (the slip's titles,
                          counts and empty state). StudioSlip draws it

  lib/
    research/             The maths. Pure functions, no React, fully unit tested.
                          knownGame.ts is one made-up game for those tests. No page loads it.
      standOuts/          What stands out on each page, positives and concerns: slate.ts (Games),
                          studio/matchup.ts (Matchup) with viewKeys (the keys a slot files its
                          lists under), playerMarket.ts (a player's chart and zones), playerBoard.ts (the board, when no player is named),
                          leaders.ts (Leaders), team.ts (a club); wording.ts (the sample and record phrases every
                          finding uses); gameLines.ts and props.ts (line records and featured
                          props); lineups.ts (recent form); signals.ts (recent form and the split
                          without a teammate); splits.ts (the zone findings); injuries.ts; targets.ts
                          (what a finding points at); studioLists.test.ts checks every list the
                          side panel can show
      studio/             The Studio screens' maths: duel edges, scoring share, leaders, the radar,
                          tip windows, slate cells, the injury boost, the order of a player's props,
                          and breakdownLabels (zone, shot and play names, and which breakdown
                          view shows a stand-out's target)
      broadcast/          Maths Studio and the map took over from the first Broadcast design:
                          slate filter, prop log, prop queue, duels, court spots (where the starters
                          stand and how big their tokens are) and the props data (broadcastProps: the
                          board, who a named player is and his partner, which market it charts).
                          playerBoard.ts is the Players board: one row per featured prop, the
                          last-10 bars and the five performers
      sample.ts           The sample windows, how many games each takes (SAMPLE_WINDOW_SIZE),
                          and their labels for every switch (SAMPLE_LABELS, sampleOptions)
      propWindows.ts      The Players chart's windows (L5, L10, season, 2025, head to head)
                          and each one's hit rate. L5, L10 and season stay in 2026-27.
                          2025 is last season. Head to head counts both.
      team/               One club's nights, the chart windows, win, cover, over, and the streak
      logHeadline.ts      The one sentence over a player's chart
      zones.ts            The five shot-zone labels (`COURT_ZONES`) and `zoneRows` for the
                          list under a narrow court; zoneShade.ts paints a zone from the
                          opponent's defensive rank
    map/                  The map's maths: projection, the state a visitor leaves (stateMark), flight arcs, the flight tip and the
                          travel line (miles and time-zone shift), miniFlight (one trip cropped
                          for a small drawing), zoom (scale and position kept on screen, zooming
                          around a point); arena data stays in arenas.ts
    glossary.ts           Plain-English meaning of every abbreviation, stat code and grade
    color.ts              Contrast maths; themeContrast.test.ts checks every palette's text
    search/               The player and team search: catalog.ts matches a query,
                          destination.ts picks the game a row opens, trending.ts
                          ranks the night's players by how far their last five sit
                          from their season
    routes.ts             Every in-app URL is built here, with Studio Matchup's sections
                          (STUDIO_MATCHUP_SECTIONS) and each page's defaults
    preview.ts            Which style a page belongs to, and where the Styles switch leads
    activeSection.ts      Which section of a page is in view
    headerCollapse.ts     When a page header's first row folds or opens while scrolling
    sheetDrag.ts          Where a dragged bottom sheet sits, and whether letting go closes it
    navPending.ts         Whether a tap on a link opens another page in this tab
    scrollMemory.ts       Where each page was scrolled to, for Back
    appColors.ts          Studio's Original bar and page colours for the manifest and the
                          browser bar; appColors.test.ts keeps them equal to globals.css
    appIcon.tsx           The home-screen icon, drawn as a PNG with next/og
    slateDate.ts          Which slate date a page opens on
    slateGroups.ts        The date menu's phases, and the months inside each one
    slateTeams.ts         Which nights the date menu's chosen clubs play, and their record order
    realSlate.ts          The saved schedule's pinned night, and the night Games opens on
    format.ts             Dates ("Tonight" or the weekday, for date menus), names, signed numbers
    flash.ts              Lights up the spot on the page a stand-out points at
    cn.ts                 Class-name helper

  data/
    types.ts              The shapes every screen reads
    repository.ts         The only door between the screens and the data
    fixtures/nba/         The 30 teams, the book colours, the checked headshot names, and the saved schedule, Odds API lines, BallDontLie lines, lineups, box scores, injuries, team averages, pace, props, shot zones and the headshot map. There is no second, made-up slate

  hooks/                  useMediaQuery, useSheetSide (bottom sheets on phones), useHydrated,
                          useLocateStandOut, useSectionSpy (follows the section in view and
                          scrolls to one, below a sticky header if there is one),
                          useCollapsingHeader (folds a header row on a scroll down),
                          useSheetDrag (swipe a bottom sheet down to close it),
                          usePressFeedback (lets iOS show pressed fills), useNavigationPending
                          (the page a tapped link is opening), usePageArrival (a page fades in),
                          useScrollMemory (a page's scroll position for Back; scrollPageToTop),
                          useStepKeys (arrow keys through a list)

scripts/
  page-check.js           The page check, run in the browser (see "Checking a page"); the
                          phone tests load it too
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

Studio's look comes from the token names in `globals.css`: `@theme` declares the root values, and `.theme-studio` overrides them for everything inside it. `ThemeScope` (in `(studio)/layout.tsx`) applies the class and gives sheets and popovers a portal container inside it, so a pop-up keeps the page's theme. Original and Harbor (`.studio-original`, `.studio-harbor`) set the colours on Studio's frame; the map and court sit on `stage`.

| Token | What it is for | Studio |
| --- | --- | --- |
| `text-caption` | Field labels, small notes | 12px |
| `text-label` | Controls, chips, secondary lines | 13px |
| `text-body` | Running text, prices | 14px |
| `text-name` | Player names | 16px |
| `text-title` | Card titles, team names | 22px |
| `text-headline` | Page titles | 28px |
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
| `renderWindowControlComponent`, `setWindowScope` | `MatchupSampleControl.tsx`, with the URL state in `studioParams.ts` |
| `setMatchupDirection`, `setTeamCompView` | Gone. Team efficiency and the radar sit in Lineups (`StudioTeamEfficiency.tsx`, `StudioTeamRadar.tsx`) |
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
- Studio's pages read 2026-27. A player's 2025-26 games show on his chart and in a matchup sample, not as their own slate.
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
3. Where a price shows its book, put the book's `BookBadge` next to it inside the button, never its code as text. Studio shows no book (`books: false` in `STUDIO_PRICE_LOOK`).
4. Pass `best` only from the data (`isBest` on game markets and line offers). The UI never decides which price is best.
5. Anything that is not a price, such as a link into the matchup, uses `ResearchMatchupLink` or another quiet text action, so it never looks like one.

### Add URL state to a page

1. Add the parameter to the screen's hook in `features/studio/studioParams.ts`, as a nuqs parser with its default (`useQueryState` or `useQueryStates`), so a default stays out of the URL.
2. Put the default next to the page's other defaults in `src/lib/routes.ts` (such as `STUDIO_MATCHUP_DEFAULTS`), so links built there leave it out too.
3. If the Stand Outs depend on it, file one list per value under a view key (`standOuts/studio/viewKeys.ts`), as Matchup does.

### Add a stat

1. Add the code to `StatId` in `src/data/types.ts`.
2. Add it to `STAT_IDS` and `STAT_FAMILIES` in `src/lib/research/stats.ts`, with how it is read from a box score.
3. A market tab appears for every stat the saved props file posts for that player.

### Add a league

The first URL segment is the league, and every repository function takes it. To add one:

1. Add its id to `LeagueId` in `src/data/types.ts`.
2. Add fixtures under `src/data/fixtures/<league>/` and a repository function that reads them.
3. Add the league to `generateStaticParams` in `src/app/[league]/layout.tsx`.
4. Move what is specific to basketball behind the league: the stat list (`lib/research/stats.ts`), positions, and the half-court in `components/research/players/SpatialCourt.tsx`. In the full product this is the `sports-config` package from the tech plan.
5. Return it from `getLeagues` in `src/data/repository.ts`. Studio's league menu on phones (`features/studio/shell/StudioLeagueMenu.tsx`) lists it from there and switches with `switchLeagueHref`. The sports row (`StudioSports.tsx`) is a separate list: a sport is drawn there before it is a league, and it becomes the filled chip when its id is the league on screen. It does not navigate until that sport is a real league.

### Connect the real backend

1. Replace the body of each function in `src/data/repository.ts` with a request. Keep the signatures.
2. Delete `src/data/fixtures/`. Keep `types.ts`.
3. Change the two functions in `src/components/media/imageUrls.ts` to point at licensed image storage.

`docs/DATABASE.md` lists which tables each repository function will read.

## Next.js rules this project follows

This project uses Next.js 16 with Cache Components and partial prefetching switched on (`next.config.ts`). A few things differ from older Next.js versions:

- **`params` is a promise.** Pages and layouts are plain functions that pass `params` to an `async` child inside `<Suspense>`. Awaiting it at the top of the page would block the shared, prefetched shell.
- **Every dynamic segment has `generateStaticParams`**, so each league's pages are built ahead of time.
- **The side panel's content is a parallel route.** `(studio)/@standouts/` mirrors the group's page URLs, and the group's layout receives it as the `standouts` prop next to `children`. Each page URL needs a matching file there. `@standouts/default.tsx` covers any URL that has none; without it a full page load of that URL would be a 404. The slot stays in the tree even while the panel is closed (Studio renders it in a hidden element), otherwise the dev overlay reports the segment as dropped from rendering. `(studio)/@rail/` is the Players card's top performers; its `default.tsx` is empty, so every other page leaves that layer out.
- **Functions cannot be passed from a server component to a client component.** This is why each URL-state container has a client `…Fallback` instead of receiving callbacks from the page.
- **No `Math.random()` or `Date.now()` in a component.** The Eastern day is read once per request in `getRealSlateDates`, after `connection()`, and passed down as data. A night is called Tonight only when that day has games. When it does not, Studio opens on the next night that does and labels it with the weekday.
- **Redirects live in `next.config.ts`**, not in page files.
- **Anything saved in the browser** (the slip, the last matchup view) is read through `useSlip()` or after `useHydrated()` is true, so the first render matches the server.

`AGENTS.md` points coding assistants at the Next.js documentation bundled in `node_modules/next/dist/docs/`.

## Tests

Unit tests sit next to the code they test (`*.test.ts`) and cover the research maths and the saved schedule:

- `src/lib/research/research.test.ts`, `hitRate.test.ts`, `logHeadline.test.ts`: stats and their names in a sentence, hit rates, samples, and the sentence over a player's chart
- `src/lib/research/leaders.test.ts`: a leader's record for each window
- `src/lib/research/standOuts/*.test.ts`: what each page calls good or bad, the limits, and that small samples and missing data are never called out; `studioLists.test.ts`: every list the side panel can show names its sample, stays off small samples, keeps its figure short and points at a spot
- `src/lib/research/availability.test.ts`: who counts as ruled out, who is named on the odds row, and the order and words of an injury report
- `src/lib/research/broadcast/courtSpots.test.ts`: the starters on the court never overlap or leave it, at any width
- `src/lib/research/broadcast/broadcastProps.test.ts`: who Players opens on and his compare partner, worked out from the rotations alone, and which market it charts
- `src/lib/research/studio/*.test.ts`: the Studio screens' duel edges, scoring share, leaders, the radar, tip windows, the injury boost, the order of a player's props, and what each slate price shows (`slateCell.test.ts`: a missing line or price stays empty)
- `src/lib/research/broadcast/playerBoard.test.ts`: the board's last-10 rate, a short sample left out of the strip, and over meaning strictly greater than the line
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
- `src/data/repository.test.ts`: the NBA league, and that every book's tile is readable

The phone tests (`e2e/phone/`, Playwright) load every Studio and map case at 360px (Chromium), 390 and 430px (WebKit), run the page check on each in phone mode and compare what it finds with `e2e/phone/known-issues.json`. A problem not on that list fails, and so does one on the list that has gone, until its entry is removed: the list only shrinks. `npm run test:phone` builds the site and serves it on port 3220, or reuses a server already there (`npx next start -p 3220`). `npm run test:phone:record` rewrites the list and the screenshots in `docs/phone-baseline/`; after a fix, its diff should only remove entries. The rules are in `docs/PHONE.md`. `e2e/phone/homeBar.spec.ts` checks that the tab bar and the sheets clear an iPhone's home indicator: Playwright cannot give a page one, so it sets `--safe-bottom` on `<html>` to 34px, which `pb-safe` reads before `env(safe-area-inset-bottom)`. `e2e/phone/header.spec.ts` checks the page header: the crumb row is 44px on every page, on Matchup it folds after a scroll down so only the tabs sit under the top bar and comes back on a scroll up, the tab row follows the chosen section, and Players shows its date crumb whole. `e2e/phone/sheet.spec.ts` checks Studio's bottom sheet: one handle and one title row with a 44px close that overlaps nothing, Stand Outs named once, a long drag on the handle closing it and handing focus back, a short one springing back, Escape, and (at 360px, through Chromium's touch events) a pull on the body closing it. `e2e/phone/native.spec.ts` checks the app feel: with page loads held back, a tapped tab is current at once and the loading line shows; Back and a return to a tab keep the scroll position, and tapping the open tab scrolls to the top; a search field asks for a Search key and the tab bar steps aside while it has focus; the × plays the sheet's slide-out; the browser bar matches the top bar in Original and Harbor; the manifest is standalone and its icons are PNGs; and a tap shows no grey flash. These tests are not part of `npm run check` yet, because they need a build and installed browsers.

The page check (`scripts/page-check.js`) can also be run by hand at the wider widths, and `scripts/bundle-sizes.mjs` measures a production build; see "Checking a page".

## Not in this project yet

- Database, API, sign-in, payments and live data feeds
- A service worker (the offline part of the PWA; the manifest and icons are built)
- Leagues other than the NBA. The top bar already shows NFL, NHL, CBB, Soccer, CFB, MLB and WNBA beside it; those marks do not open a page
- An official logo. `PlaceholderMark` (Studio's phone top bar) and `src/app/icon.svg` (the favicon) stand in for it; `data-placeholder="logo"` marks the stand-ins in the page
- Licensed images: team logos and headshots load from NBA.com, and the sports in the top bar are the leagues' own logos in `public/sports`. Both are fine for development and **not licensed for a public launch**
